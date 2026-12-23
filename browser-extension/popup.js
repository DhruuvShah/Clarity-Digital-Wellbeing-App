import { mountGlass } from './glass.js'
document.querySelectorAll('.lens-fill').forEach(el=>mountGlass(el))
const mode = document.querySelector('#mode')
const button = document.querySelector('footer button')
let local = false
const date = document.querySelector('#day')
const today = ()=>new Date().toLocaleDateString('sv-SE')
date.onchange = ()=>refresh()
async function refresh(message='sync') {
  if (button.disabled) return
  mode.disabled = button.disabled = true
  const data = await chrome.runtime.sendMessage(message).catch(()=>null)
  const status = document.querySelector('#status')
  status.textContent = data?.status || 'Could not connect'
  status.classList.toggle('live',data?.status === 'Connected')
  document.querySelector('#site').textContent = data?.active || 'Paused'
  document.querySelector('#sync').textContent = data?.count ? data.count+' pending' : data?.synced ? 'Synced '+new Date(data.synced).toLocaleTimeString() : 'No reports yet'
  mode.disabled = !data
  local = Boolean(data?.local)
  document.querySelector('#choice').textContent = data?.local ? 'Connect to desktop' : 'Browser only'
  document.querySelector('#action').textContent = data?.local ? 'Refresh' : 'Sync now'
  document.querySelector('#note').textContent = 'Takt '+chrome.runtime.getManifest().version+' · '+(data?.local
    ? 'Daily totals stay private in this browser. Connect for automatic sync of future activity.'
    : data?.status==='Open Takt to connect' ? 'Sign in to Takt once to start recording offline.'
    : 'Offline reports sync automatically when the same profile reconnects.')
  date.hidden = !local
  if (data?.local) {
    date.max = today()
    if (!date.value) date.value = date.max
    const day = data.days?.[date.value]
    const ms = day?.ms || 0
    document.querySelector('#sync').textContent = Math.floor(ms/60000)+'m '+Math.floor(ms/1000%60)+'s · '+((day?.bytes || 0)/1048576).toFixed(1)+' MB'
  }
  const minute = Math.floor(Date.now()/60000)
  const samples = Array.from({length:30},(_,i)=>data?.minutes?.[minute-29+i] || 0)
  const seconds = Math.floor(samples.reduce((a,b)=>a+b,0)/1000)
  document.querySelector('#time').textContent = Math.floor(seconds/60)+'m '+seconds%60+'s'
  document.querySelector('#bars').replaceChildren(...samples.map((ms,i)=>{
    const bar = document.createElement('i')
    bar.style.height = Math.min(100,ms/600)+'%'
    bar.classList.toggle('empty',!ms)
    bar.title = new Date((minute-29+i)*60000).toLocaleTimeString()+' · '+Math.round(ms/1000)+'s'
    return bar
  }))
  button.disabled = false
}
button.onclick = ()=>refresh()
mode.onclick = ()=>refresh(local?'desktop':'local')
refresh()
setInterval(refresh, 15000)
