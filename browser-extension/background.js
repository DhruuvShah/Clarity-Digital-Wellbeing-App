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
  let desktop = snapshot.port && await connect(snapshot.port).catch(()=>null)
  if (!desktop) desktop = await Promise.any(Array.from({length:11},(_,i)=>connect(3000+i))).catch(()=>null)
  if (!desktop?.owner) return mutate(s=>{
    s.owner = s.active = null
    s.status = desktop?.code === 401 ? 'Sign in to Dayarc' : desktop ? 'Storage unavailable' : 'Open Dayarc on Windows'
  })
  const {owner,port,post} = desktop
  const batch = await mutate(s=>{
    if (s.owner !== owner) s.active = null
    s.owner = owner
    s.port = port
    s.status = 'Connected'
    s.queue = [...s.queue,...s.pending].filter(r=>r.owner===owner)
    s.pending = []
  })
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
chrome.runtime.onMessage.addListener((msg,_,reply)=>{
  if (msg !== 'sync') return
  sync().then(s=>reply({status:s.status,active:s.active,count:s.queue.length+s.pending.length,synced:s.synced})).catch(()=>reply(null))
  return true
})
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='dayarc') sync()})
chrome.runtime.onStartup.addListener(sync)
chrome.runtime.onInstalled.addListener(sync)
chrome.alarms.get('dayarc').then(a=>{if(!a) chrome.alarms.create('dayarc',{periodInMinutes:0.5})})
