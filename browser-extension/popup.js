import { mountGlass } from './glass.js'
document.querySelectorAll('.lens-fill').forEach(el=>mountGlass(el))
const date = document.querySelector('#day')
let snapshot
let refreshing = false

function format(total) {
  const ms = total?.ms || 0
  return Math.floor(ms/60000)+'m '+Math.floor(ms/1000%60)+'s · '+((total?.bytes || 0)/1048576).toFixed(1)+' MB'
}
function renderDay() {
  const previous = snapshot?.archive?.[date.value]
  document.querySelector('#total').textContent = format(snapshot?.days?.[date.value])
  document.querySelector('#archive').textContent = previous ? 'Earlier private totals · '+format(previous) : ''
}
date.onchange = renderDay

async function refresh() {
  if (refreshing) return
  refreshing = true
  const data = await chrome.runtime.sendMessage('sync').catch(()=>null)
  refreshing = false
  const status = document.querySelector('#status')
  status.textContent = data?.status || 'Unavailable'
  status.classList.toggle('live',data?.status==='Connected')
  document.querySelector('#site').textContent = data?.active || 'Paused'
  document.querySelector('#sync').textContent = !data ? 'Could not read browser activity'
    : data.count ? data.count+' pending' : data.synced ? 'Last sync · '+new Date(data.synced).toLocaleString() : 'Automatic sync'
  document.querySelector('#note').textContent = 'Takt '+chrome.runtime.getManifest().version+' · '+(data?.bound
    ? 'Activity saves here and syncs automatically with your Takt profile.'
    : 'Activity saves here and syncs to the next signed-in Takt profile.')
  if (data) snapshot = data
  const now = new Date()
  const today = new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  if (!date.value || date.value===date.max) date.value = today
  date.max = today
  renderDay()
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
}
refresh()
setInterval(refresh, 15000)
