const browser = navigator.userAgent.includes('Edg/') ? 'msedge' : 'chrome'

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

// Persist a consistent snapshot before acknowledging a measurement or sending
// a report. Only the sampling cursor is tied to a particular browser session.
const database = new Promise((resolve,reject)=>{
  const request = indexedDB.open('takt-activity',1)
  request.onupgradeneeded = ()=>request.result.createObjectStore('journal')
  request.onsuccess = ()=>resolve(request.result)
  request.onerror = ()=>reject(request.error)
})

async function journal(value) {
  const db = await database
  return new Promise((resolve,reject)=>{
    const tx = db.transaction('journal', value ? 'readwrite' : 'readonly', {durability:'strict'})
    const store = tx.objectStore('journal')
    const request = value ? store.put(value,'state') : store.get('state')
    tx.oncomplete = ()=>resolve(request.result)
    tx.onabort = ()=>reject(tx.error)
  })
}

const ready = (async()=>{
  const session = await chrome.storage.session.get(['runId','state'])
  const runId = session.runId || crypto.randomUUID()
  await chrome.storage.session.set({runId})
  const {browserOnly} = await chrome.storage.local.get('browserOnly')
  const s = await journal() || session.state || {
    queue:[], pending:[], status:'Connecting', local:!!browserOnly
  }
  s.privateDays ??= {}
  if (s.today) {
    s.privateDays[s.today.day] = s.today
  }
  if (s.local) s.owner = 'local'
  if (s.runId !== runId) {
    s.active = null
    s.at = 0
    s.runId = runId
  }
  await journal(s)
  if (session.state) await chrome.storage.session.remove('state')
  return s
})()

// One serialized writer. A failed commit cannot leak an uncommitted report
// into the uploader or leave an acknowledged report with a new ID.
let writes = ready
function mutate(fn) {
  const prior = writes
  const run = prior.then(async previous=>{
    const state = structuredClone(previous)
    await fn(state)
    await journal(state)
    return state
  })
  writes = run.catch(error=>{console.error('Unable to save activity',error); return prior})
  return run
}

function record(s, domain, time, ms, bytes) {
  if (!domain || !s.owner) return
  const day = dateKey(time)
  if (s.local) {
    // This mode has no domain history and never queues reports for an account.
    const total = s.privateDays[day] ??= {day,ms:0,bytes:0}
    total.ms += ms
    total.bytes += bytes
    return
  }
  let r = s.pending.find(v => v.owner === s.owner && v.domain === domain && v.day === day && v.ms+ms <= 86400000 && Number.isSafeInteger(v.bytes+bytes))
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
    if (s.minutes) {
      const first = Math.floor(now/60000)-29
      for (const minute of Object.keys(s.minutes)) if (+minute<first) delete s.minutes[minute]
    }
    if (s.active && now > s.at && now-s.at <= 75000 && idle !== 'locked') {
      // Keep the rolling 30-minute chart across restarts.
      // Split crossings at the minute boundary instead of moving whole samples.
      s.minutes ??= {}
      for (let at=s.at; at<now;) {
        const minute = Math.floor(at/60000)
        const end = Math.min(now,(minute+1)*60000)
        s.minutes[minute] = (s.minutes[minute] || 0) + end-at
        at = end
      }
      const midnight = new Date(now).setHours(0,0,0,0)
      if (s.at < midnight) record(s,s.active,s.at,midnight-s.at,0)
      record(s,s.active,now,now-Math.max(midnight,s.at),0)
    }
    s.active = win?.focused && idle === 'active' && s.owner ? host(win.tabs.find(t=>t.active)?.url) : null
    s.at = now
  })
}

// Checkpoint active time between alarms. Window events capture normal closes.
// A suspended worker resumes via Chrome alarms, without counting closed time.
setInterval(()=>{ writes.then(s=>{if(s.active) sample().catch(console.error)}) },5000)
chrome.windows.onRemoved.addListener(()=>sample())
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
    if (s.local) return
    if (desktop?.code === 401) {
      // Explicit sign-out stops attribution. A closed app just means offline.
      s.owner = s.active = s.synced = null
      s.minutes = {}
      s.status = 'Sign in to Takt'
    } else {
      s.status = s.owner ? 'Saved offline' : 'Open Takt to connect'
    }
  })
  const {owner,port,post} = desktop
  const batch = await mutate(s=>{
    if (s.local) return
    if (s.owner !== owner) {
      s.active = s.synced = null
      s.minutes = {}
    }
    s.owner = owner
    s.port = port
    s.status = 'Connected'
    // Freeze payloads before transmission. New samples get new report IDs,
    // even when a response is lost after the server committed the old one.
    s.queue = s.queue.concat(s.pending.filter(r=>r.owner===owner))
    s.pending = s.pending.filter(r=>r.owner!==owner)
  })
  if (batch.local) return batch
  await sample()
  const accepted = new Set()
  let retry = false
  for (const item of batch.queue.filter(r=>r.owner===owner).slice(0,100)) {
    const result = await post('track',item).catch(()=>null)
    if (result?.status === 204) accepted.add(item.id)
    else {
      retry = true
      if (result?.status !== 400) break
    }
  }
  return mutate(s=>{
    if (accepted.size) {
      s.queue = s.queue.filter(r=>!accepted.has(r.id))
      s.synced = Date.now()
    }
    if (retry) s.status = 'Waiting to retry'
  })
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
    chrome.runtime.reload()
  } catch { /* NSIS may still be replacing the folder. Retry on the next tick. */ }
}

async function changeMode(local) {
  await sending
  await sample()
  await mutate(s=>{
    if (s.local === local) return
    s.local = local
    s.owner = local ? 'local' : null
    s.minutes = {}
    s.active = null
    s.synced = null
  })
}
chrome.runtime.onMessage.addListener((msg,_,reply)=>{
  if (!['sync','local','desktop'].includes(msg)) return
  const respond = async()=>{
    if (msg !== 'sync') await changeMode(msg === 'local')
    const s = await sync()
    reply({status:s.status,active:s.active,count:[...s.queue,...s.pending].filter(r=>r.owner===s.owner).length,synced:s.synced,
      local:s.local,minutes:s.minutes || {},days:s.local ? s.privateDays : undefined})
  }
  respond().catch(()=>reply(null))
  return true
})
chrome.alarms.onAlarm.addListener(a=>{
  if(a.name==='dayarc') sync().then(reloadIfUpdated).catch(console.error)
})
chrome.runtime.onStartup.addListener(()=>sync())
chrome.runtime.onInstalled.addListener(sync)
chrome.alarms.get('dayarc').then(a=>{if(!a) chrome.alarms.create('dayarc',{periodInMinutes:0.5})})
