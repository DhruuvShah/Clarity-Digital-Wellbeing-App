import { Lens } from '../components/Lens'
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { format, subDays, isSameDay } from 'date-fns'
import { ChevronLeft, ChevronRight, Share2, ArrowUpRight } from 'lucide-react'
import { useHistoricalData, saveFeelingLog } from '../lib/db'
import { AppUsage, DailyUsage } from '../lib/types'
import { formatDuration } from '../lib/data'
import { AppIcon } from '../components/AppIcon'
import { AppDetailModal } from '../components/AppDetailModal'
import { DailyShareModal } from '../components/DailyShareModal'
import { useDailyGoal } from '../hooks/useDailyGoal'
import { AtAGlance } from '../components/AtAGlance'
import { Horizon } from '../components/Horizon'

function Reflection({day}:{day:DailyUsage}) {
  const [note,setNote] = useState(day.feelingLog || '')
  const [status,setStatus] = useState('Save')
  async function save() {
    setStatus('Saving…')
    try { await saveFeelingLog(format(day.fullDate,'yyyy-MM-dd'),note); setStatus('Saved') }
    catch { setStatus('Retry') }
  }
  return <div className="panel flex items-center gap-3">
    <input className="flex-1 min-w-0" aria-label="Daily reflection" placeholder="How did your screen time feel?" value={note}
      maxLength={2000} onChange={e=>{setNote(e.target.value); setStatus('Save')}}/>
    <button className="chip" onClick={save} disabled={status==='Saving…'}>{status}</button>
  </div>
}

export function Dashboard() {
  const {data,loading,error} = useHistoricalData()
  const [index,select] = useState(0)
  const [share,setShare] = useState(false)
  const [app,setApp] = useState<AppUsage|null>(null)
  const [insights,setInsights] = useState(false)
  const [goal] = useDailyGoal()
  useEffect(()=>{ fetch('/api/health').then(r=>r.json()).then(h=>setInsights(h.insights)).catch(()=>{}) },[])
  if (loading) return <div className="p-10">Loading activity…</div>
  const days: DailyUsage[] = Array.from({length:30},(_,i)=>{
    const fullDate = subDays(new Date(),i)
    return data.find(day=>isSameDay(day.fullDate,fullDate)) || {fullDate,date:format(fullDate,'MMM d'),apps:[],totalTimeMs:0}
  })
  const day = days[index]
  const total = day.totalTimeMs
  const apps = day.apps.filter(a=>a.timeSpentMs>0).sort((a,b)=>b.timeSpentMs-a.timeSpentMs)
  const web = day.apps.flatMap(a=>a.tabs || []).reduce((s,t)=>s+t.timeSpentMs,0)
  const start = Math.min(23,Math.floor(index/7)*7)
  const week = days.slice(start,start+7).reverse()
  const peak = Math.max(1,...week.map(d=>d.totalTimeMs))
  return <div className="overview space-y-5">
    <header className="flex items-center gap-2">
      <h1 className="mr-auto">Overview</h1>
      <div className="chip flex items-center gap-3">
        <button aria-label="Previous day" disabled={index===29} onClick={()=>select(index+1)}><ChevronLeft size={16}/></button>
        <button title="Return to today" onClick={()=>select(0)}>{index?format(day.fullDate,'EEE, MMM d'):'Today, '+format(day.fullDate,'MMM d')}</button>
        <button aria-label="Next day" disabled={!index} onClick={()=>select(index-1)}><ChevronRight size={16}/></button>
      </div>
      <button className="chip" title="Share this day" onClick={()=>setShare(true)}><Share2 size={17}/></button>
    </header>
    {error && <p role="alert">Activity unavailable. Retrying in a few seconds.</p>}
    <section className="hero">
      <Horizon/>
      <div className="relative">
        <p>Screen time</p><strong>{formatDuration(total)}</strong>
        <div className="meter"><i style={{width:Math.min(100,total/goal*100)+'%'}}/></div>
        <Link className="hero-goal" to="/timers"><Lens strength={17}><Horizon/></Lens><span>{formatDuration(Math.abs(goal-total))} {total>goal?'over':'left of'} your {formatDuration(goal)} goal</span> <ArrowUpRight size={14}/></Link>
      </div>
    </section>
    <div className="summary">
      <section className="panel">
        <h2>Daily rhythm</h2>
        <div className="week">{week.map(d=>
          <button key={d.date} aria-pressed={d===day} title={d.date+' · '+formatDuration(d.totalTimeMs)} onClick={()=>select(days.indexOf(d))}>
            <span><i style={{height:100*d.totalTimeMs/peak+'%'}}/></span>{format(d.fullDate,'EEE')}
          </button>)}</div>
        <Link className="stat" to="/web-activity">Website time <b>{formatDuration(web)}</b><ArrowUpRight size={15}/></Link>
        <div className="stat">Focus changes <b>{apps.reduce((sum,a)=>sum+a.openCount,0)}</b></div>
      </section>
      <section className="panel">
        <h2>Applications <small>{apps.length}</small></h2>
        <div className="apps">
          {!apps.length && <p>{index?'No foreground activity recorded.':'Use another app for a few seconds. Your first activity will appear here automatically.'}</p>}
          {apps.map(a=><button key={a.id} onClick={()=>setApp(a)}>
            <AppIcon name={a.name} src={a.iconUrl} size="sm"/>
            <div className="flex-1 min-w-0"><div className="truncate">{a.name}</div>
              <div className="meter"><i style={{width:100*a.timeSpentMs/total+'%'}}/></div></div>
            {formatDuration(a.timeSpentMs)}
          </button>)}
        </div>
      </section>
    </div>
    {insights && !index && <AtAGlance apps={apps} totalTimeMs={total}/>}
    <Reflection key={day.date+(day.feelingLog || '')} day={day}/>
    {app && <AppDetailModal initialDate={day.date} app={app} history={data} onClose={()=>setApp(null)}/>}
    {share && <DailyShareModal apps={apps} totalTimeMs={total} date={day.fullDate} onClose={()=>setShare(false)}/>}
  </div>
}
