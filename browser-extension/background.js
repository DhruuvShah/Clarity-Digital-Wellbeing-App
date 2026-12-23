const browser = navigator.userAgent.includes('Edg/') ? 'msedge' : 'chrome'
const storage = chrome.storage.session
const host = url => {
  try {
    const {protocol, hostname} = new URL(url)
    if (!['http:', 'https:'].includes(protocol) || ['localhost','127.0.0.1','[::1]'].includes(hostname)) return null
    return hostname.replace(/^www\./, '')
  } catch { return null }
}
function dateKey(time) {
  const d = new Date(time)
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
}

// A single writer prevents concurrent response events losing increments.
let writes = Promise.resolve()
function mutate(fn) {
  const run = writes.then(async () => {
    const {state = {queue:[], pending:[], status:'Connecting'}} = await storage.get('state')
    if (state.local === undefined) {
      const {browserOnly=false} = await chrome.storage.local.get('browserOnly')
      state.local = browserOnly
      if (browserOnly) state.owner = 'local'
    }
    await fn(state)
    await storage.set({state})
    return state
  })
  writes = run.catch(console.error)
  return run
}
function record(s, domain, time, ms, bytes) {
  if (!domain || !s.owner) return
  const day = dateKey(time)
  if (s.local) {
    // This mode has no domain history and never queues reports for an account.
    if (day !== dateKey(Date.now())) return
    if (s.today?.day !== day) s.today = {day,ms:0,bytes:0}
    s.today.ms += ms
    s.today.bytes += bytes
    return
  }
  let r = s.pending.find(v => v.domain === domain && v.day === day)
  if (!r) {
    r = {id:crypto.randomUUID(), owner:s.owner, browser, domain, day, ms:0, bytes:0}
    s.pending.push(r)
  }
  r.ms += ms
  r.bytes += bytes
}

function sample() {
  const now = Date.now()
  return mutate(async s => {
    const [win, idle] = await Promise.all([chrome.windows.getLastFocused({populate:true}).catch(()=>null), chrome.idle.queryState(60)])
    if (s.active && now > s.at && now-s.at <= 75000 && idle !== 'locked') {
      // Keep only 30 one-minute totals for the current session's popup.
      // Split crossings at the minute boundary instead of moving whole samples.
      s.minutes ??= {}
      for (let at=s.at; at<now;) {
        const minute = Math.floor(at/60000)
        const end = Math.min(now,(minute+1)*60000)
        s.minutes[minute] = (s.minutes[minute] || 0) + end-at
        at = end
      }
      const first = Math.floor(now/60000)-29
      for (const minute of Object.keys(s.minutes)) if (+minute<first) delete s.minutes[minute]
      const midnight = new Date(now).setHours(0,0,0,0)
      if (s.at < midnight) record(s,s.active,s.at,midnight-s.at,0)
      record(s,s.active,now,now-Math.max(midnight,s.at),0)
    }
    s.active = win?.focused && idle === 'active' && s.owner ? host(win.tabs.find(t=>t.active)?.url) : null
    s.at = now
  })
}

chrome.idle.setDetectionInterval(60)
chrome.idle.onStateChanged.addListener(()=>sample())
chrome.windows.onFocusChanged.addListener(()=>sample())
chrome.tabs.onActivated.addListener(()=>sample())
chrome.tabs.onUpdated.addListener((_,change,tab) => { if (tab.active && change.url) sample() })
chrome.webRequest.onCompleted.addListener(d => {
  if (d.tabId < 0 || d.fromCache || d.method === 'HEAD' || d.statusCode === 304 || !host(d.url)) return
  const bytes = Number(d.responseHeaders?.find(h=>h.name.toLowerCase()==='content-length')?.value)
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return
  const tab = d.type === 'main_frame' ? Promise.resolve({url:d.url}) : chrome.tabs.get(d.tabId).catch(()=>null)
  mutate(async s => record(s,host((await tab)?.url),d.timeStamp,0,bytes))
}, {urls:['http://*/*','https://*/*']}, ['responseHeaders'])

async function connect(port) {
  const base = 'http://127.0.0.1:'+port+'/api/'
  const health = await fetch(base+'health',{signal:AbortSignal.timeout(900),cache:'no-store',redirect:'error'})
  const h = await health.json()
  if (h.service !== 'dayarc' || h.protocol !== 2) throw Error('Unknown service')
  const post = (method,body) => fetch(base+'extension/'+method,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(3000),
    headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  })
  const response = await post('session',{})
  return {post, port, owner:response.ok ? (await response.json()).account : null, code:response.status}
}

async function flush() {
  const snapshot = await sample()
  if (snapshot.local) return mutate(s=>{s.status='Browser only'})
  let desktop = snapshot.port && await connect(snapshot.port).catch(()=>null)
  if (!desktop) desktop = await Promise.any(Array.from({length:11},(_,i)=>connect(3000+i))).catch(()=>null)
  if (!desktop?.owner) return mutate(s=>{
    s.owner = s.active = null
    s.minutes = {}
    s.status = desktop?.code === 401 ? 'Sign in to Takt' : desktop ? 'Storage unavailable' : 'Open Takt on Windows'
  })
  const {owner,port,post} = desktop
  const batch = await mutate(s=>{
    if (s.local) return
    if (s.owner !== owner) { s.active = null; s.minutes = {} }
    s.owner = owner
    s.port = port
    s.status = 'Connected'
    s.queue = [...s.queue,...s.pending].filter(r=>r.owner===owner)
    s.pending = []
  })
  if (batch.local) return batch
  await sample()
  for (const item of batch.queue.slice(0,100)) {
    const result = await post('track',item).catch(()=>null)
    if (result?.status !== 204) {
      await mutate(s=>{s.status='Waiting to retry'})
      break
    }
    await mutate(s=>{s.queue = s.queue.filter(r=>r.id!==item.id); s.synced=Date.now()})
  }
  return (await storage.get('state')).state
}
let sending
function sync() {
  return sending ??= flush().finally(()=>{sending=null})
}
// Unpacked installations read only their own package. The Windows installer
// replaces this directory. Never fetch or execute remote extension code.
async function reloadIfUpdated() {
  try {
    const current = chrome.runtime.getManifest()
    if (current.update_url) return
    const file = await fetch(chrome.runtime.getURL('manifest.json'),{cache:'no-store'})
    const next = await file.json()
    if (next.version === current.version || !next.version) return
    for (const path of ['background.js','popup.html','popup.js','glass.js']) {
      if (!(await fetch(chrome.runtime.getURL(path),{cache:'no-store'})).ok) return
    }
    await writes
    const {state} = await storage.get('state')
    if (state?.pending.length || state?.queue.length) return
    chrome.runtime.reload()
  } catch { /* NSIS may still be replacing the folder. Retry on the next tick. */ }
}

async function changeMode(local) {
  await sending
  await mutate(async s=>{
    if (s.local === local) return
    await chrome.storage.local.set({browserOnly:local})
    s.local = local
    s.owner = local ? 'local' : null
    s.minutes = {}
    s.active = null
    s.synced = null
    delete s.today
  })
}
chrome.runtime.onMessage.addListener((msg,_,reply)=>{
  if (!['sync','local','desktop'].includes(msg)) return
  const respond = async()=>{
    if (msg !== 'sync') await changeMode(msg === 'local')
    const s = await sync()
    reply({status:s.status,active:s.active,count:s.queue.length+s.pending.length,synced:s.synced,
      local:s.local,minutes:s.minutes || {},today:s.today?.day===dateKey(Date.now()) ? s.today : null})
  }
  respond().catch(()=>reply(null))
  return true
})
chrome.alarms.onAlarm.addListener(a=>{
  if(a.name==='dayarc') sync().then(reloadIfUpdated).catch(console.error)
})
chrome.runtime.onStartup.addListener(sync)
chrome.runtime.onInstalled.addListener(sync)
chrome.alarms.get('dayarc').then(a=>{if(!a) chrome.alarms.create('dayarc',{periodInMinutes:0.5})})
