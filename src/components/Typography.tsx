import { Button } from './Button'
import { useEffect, useState } from 'react'
import { getToken } from '../lib/api'

const faces = [
  ['display','Local Display','500'], ['headline','Local Display','600'],
  ['body','Local Text','400'], ['medium','Local Text','500'],
  ['bold','Local Text','600'], ['mono','Local Mono','400']
]
let loaded: Promise<void> | undefined
async function loadType() {
  const fonts = await Promise.all(faces.map(async ([id,name,weight])=>{
    const response = await fetch('/api/type/'+id,{headers:{Authorization:'Bearer '+getToken()}})
    if(!response.ok) throw Error('Font unavailable')
    return new FontFace(name, await response.arrayBuffer(), {weight}).load()
  }))
  fonts.forEach(font=>document.fonts.add(font))
}
async function applyFonts() {
  if (localStorage.getItem('takt-type')==='sf') {
    await (loaded ??= loadType().catch(err=>{loaded=undefined; throw err}))
  }
  document.documentElement.classList.toggle('local-type',localStorage.getItem('takt-type')==='sf')
}
export function useTypography() {
  useEffect(()=>{ applyFonts().catch(()=>localStorage.removeItem('takt-type')) },[])
}
export function Typography() {
  const [enabled,set] = useState(localStorage.getItem('takt-type')==='sf')
  const [error,fail] = useState(false)
  return <section className="panel type-setting">
    <div><h2>Typography</h2><p>Geist is included. Use your local SF Pro and SF Mono files only if licensed for Windows.</p>
    {error && <p role="alert">Couldn’t load the six local faces. Check the Apple Fonts directory.</p>}</div>
    <Button className="chip" onClick={async()=>{
      localStorage.setItem('takt-type',enabled?'geist':'sf')
      try { await applyFonts(); set(!enabled); fail(false) }
      catch { localStorage.removeItem('takt-type'); fail(true) }
    }}>{enabled?'Use Geist':'Use local SF'}</Button>
  </section>
}
