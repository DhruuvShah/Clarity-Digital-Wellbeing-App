import { mountGlass } from './glass.js'
mountGlass(document.querySelector('.lens-fill'))
const button = document.querySelector('button')
async function refresh() {
  button.disabled = true
  const data = await chrome.runtime.sendMessage('sync').catch(()=>null)
  document.querySelector('#site').textContent = data?.active || 'Paused'
  const status = document.querySelector('#status')
  status.textContent = data?.status || 'Could not connect'
  status.classList.toggle('live',data?.status === 'Connected')
  document.querySelector('#sync').textContent = data?.count ? data.count+' pending' : data?.synced ? 'Synced '+new Date(data.synced).toLocaleTimeString() : 'No reports yet'
  button.disabled = false
}
button.onclick = refresh
refresh()
