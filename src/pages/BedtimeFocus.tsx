import { Button } from '../components/Button'
import { motion, useReducedMotion } from 'motion/react'
import { Lens } from '../components/Lens'
import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { getHistoricalData } from '../lib/db'
import { format } from 'date-fns'
import { Dial } from '../components/Dial'
import { Moon, Play, Square } from 'lucide-react'

function notify(body: string) {
  if (window.clarityUpdater && Notification.permission === 'granted') new Notification('Takt',{body,silent:true})
}

export function Reminders() {
  const id = useAuth().user!.id
  const [message,show] = useState('')
  useEffect(()=>{
    let running = true
    const remind = (body:string) => { show(body); notify(body) }
    const tick = async () => {
      const now = new Date()
      const key = id + format(now,'yyyy-MM-dd')
      const finish = Number(localStorage.getItem(id+'-focus'))
      if (finish && finish <= Date.now()) {
        localStorage.removeItem(id+'-focus')
        if (Date.now()-finish<60000) remind('Focus session complete. Take a break.')
      }
      const bedtime = localStorage.getItem(id+'-bedtime')
      if (bedtime === format(now,'HH:mm') && !localStorage.getItem(key+'-rest')) {
        localStorage.setItem(key+'-rest','1')
        remind('Time to wind down for the night.')
      }
      const day = (await getHistoricalData()).at(-1)
      if (!running || !day || day.fullDate.toDateString()!==now.toDateString()) return
      const sites = new Map<string,number>()
      const apps = JSON.parse(localStorage.getItem(id+'-apps') || '{}')
      const web = JSON.parse(localStorage.getItem(id+'-web') || '{}')
      const alerts = []
      for (const app of day.apps) {
        if (app.timeSpentMs >= apps[app.id]) alerts.push(app.name)
        for (const tab of app.tabs || []) sites.set(tab.url,(sites.get(tab.url)||0)+tab.timeSpentMs)
      }
      for (const [name,time] of sites) if (time>=web[name]) alerts.push(name)
      const fresh = alerts.filter(name=>!sessionStorage.getItem(key+name))
      if (fresh.length) {
        for(const name of fresh) sessionStorage.setItem(key+name,'1')
        remind('Daily limit reached for '+fresh.join(', '))
      }
    }
    const timer = setInterval(()=>tick().catch(console.error),15000)
    return ()=>{ running=false; clearInterval(timer) }
  },[id])
  return message ? <Button className="fixed z-50 bottom-5 right-5 chip" onClick={()=>show('')}>{message} ×</Button> : null
}

export function BedtimeFocus() {
  const id = useAuth().user!.id
  const reduced = useReducedMotion()
  const options = [15,25,45,60]
  const [duration,choose] = useState(Number(localStorage.getItem(id+'-minutes')) || 25)
  const [until,setUntil] = useState(Number(localStorage.getItem(id+'-focus')))
  const [now,setNow] = useState(Date.now())
  const [bed,setBed] = useState(localStorage.getItem(id+'-bedtime') || '')
  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),1000)
    return ()=>clearInterval(timer)
  },[])
  const active = until>now
  const seconds = active ? Math.ceil((until-now)/1000) : duration*60
  return <div className="overview space-y-5">
    <h1>Focus & rest</h1>
    <div className="focus-layout">
    <section className="panel focus-panel">
      <Dial timer={Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')} value={active?seconds:0} limit={duration*60} active={active}/>
      <div className="session-controls">
        {!active && <div className="durations" role="group" aria-label="Focus duration">
          <motion.span className="duration-selector" initial={false}
            animate={{x:(options.indexOf(duration)*100)+'%'}}
            transition={reduced ? {duration:0} : {type:'spring',stiffness:445,damping:32}}>
            <Lens/>
          </motion.span>
          {options.map(m=><Button key={m} aria-pressed={m===duration} onClick={()=>choose(m)}>{m} min</Button>)}
        </div>}
        <Button className="chip primary" onClick={()=>{
          localStorage.setItem(id+"-minutes",String(duration))
          const end = active?0:Date.now()+duration*60000
          setNow(Date.now()); setUntil(end); localStorage.setItem(id+'-focus',String(end))
        }}>{active?<Square/>:<Play/>}{active?'End session':'Start focus'}</Button>
      </div>
    </section>
    <section className="panel bedtime">
      <Moon size={36}/><h2>Bedtime reminder</h2>
      <div className="flex gap-4 items-center">
        <input type="time" className="chip" value={bed} aria-label="Bedtime" onChange={e=>{
          setBed(e.target.value); localStorage.setItem(id+'-bedtime',e.target.value)
        }}/>
        {bed && <Button onClick={()=>{setBed('');localStorage.removeItem(id+'-bedtime')}}>Turn off</Button>}
      </div>
      <p className="text-text-muted mt-4">Keep Takt open or minimized for reminders. Your Windows sound and app settings stay unchanged.</p>
    </section>
    </div>
  </div>
}
