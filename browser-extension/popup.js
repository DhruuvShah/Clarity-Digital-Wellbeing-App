import { mountGlass } from './glass.js'
mountGlass(document.querySelector('.lens-fill'))
const button = document.querySelector('button')
async function refresh() {
  if (button.disabled) return
  button.disabled = true
  const data = await chrome.runtime.sendMessage('sync').catch(()=>null)
  const status = document.querySelector('#status')
  status.textContent = data?.status || 'Could not connect'
  status.classList.toggle('live',data?.status === 'Connected')
  document.querySelector('#site').textContent = data?.active || 'Paused'
  document.querySelector('#sync').textContent = data?.count ? data.count+' pending' : data?.synced ? 'Synced '+new Date(data.synced).toLocaleTimeString() : 'No reports yet'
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
button.onclick = refresh
refresh()
setInterval(refresh, 15000)
