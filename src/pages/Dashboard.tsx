import { Lens } from '../components/Lens'
import { Button } from '../components/Button'
import { Dial } from '../components/Dial'
import { ActivityChart } from '../components/ActivityChart'
import { lastMonth } from '../lib/period'
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { ChevronLeft, ChevronRight, Share2, ArrowUpRight, Play, AppWindow, Globe, SlidersHorizontal, MousePointer2 } from 'lucide-react'
import { useHistoricalData, saveFeelingLog } from '../lib/db'
import { AppUsage, DailyUsage } from '../lib/types'
import { formatDuration } from '../lib/data'
import { AppIcon } from '../components/AppIcon'
import { AppDetailModal } from '../components/AppDetailModal'
import { DailyShareModal } from '../components/DailyShareModal'
import { useDailyGoal } from '../hooks/useDailyGoal'
import { AtAGlance } from '../components/AtAGlance'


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
    <Button className="chip" onClick={save} disabled={status==='Saving…'}>{status}</Button>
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
  const days=lastMonth(data)
  const day = days[index]
  const total = day.totalTimeMs
  const apps = day.apps.filter(a=>a.timeSpentMs>0).sort((a,b)=>b.timeSpentMs-a.timeSpentMs)
  const web = day.apps.flatMap(a=>a.tabs || []).reduce((s,t)=>s+t.timeSpentMs,0)
  const sites=day.apps.flatMap(a=>(a.tabs || []).map(t=>({...t,parent:a}))).sort((a,b)=>b.timeSpentMs-a.timeSpentMs)
  const switches=apps.reduce((sum,a)=>sum+a.openCount,0)
  return <div className="overview dashboard">
    <header className="page-head">
      <h1>Activity</h1>
      <div className="day-picker">
        <Button title="Previous day" disabled={index===29} onClick={()=>select(index+1)}><ChevronLeft/></Button>
        <Button title="Return to today" onClick={()=>select(0)}>{index?format(day.fullDate,'EEE, MMM d'):'Today, '+format(day.fullDate,'MMM d')}</Button>
        <Button title="Next day" disabled={!index} onClick={()=>select(index-1)}><ChevronRight/></Button>
      </div>
      <Button className="tool" title="Share this day" onClick={()=>setShare(true)}><Share2/></Button>
      <Link className="chip primary" to="/bedtime-focus"><Lens strength={6}/><Play/>Focus</Link>
    </header>
    {error && <p role="alert">Activity unavailable. Retrying in a few seconds.</p>}
    <div className="instrument">
      <div className="gauge">
        <Dial value={total} limit={goal}/>
        <Link className="goal-link" to="/timers" title="Change daily goal"><Lens strength={6}/><SlidersHorizontal/>Goal · {formatDuration(goal)}</Link>
      </div>
      <div className="plot-side">
        <ActivityChart days={days} index={index} select={select}/>
        <div className="quick-stats">
          <div><span><AppWindow/>Apps used</span><b>{apps.length}</b></div>
          <div><span><MousePointer2/>Focus changes</span><b>{switches}</b></div>
          <div><span><Globe/>Web time</span><b>{formatDuration(web)}</b></div>
        </div>
      </div>
    </div>
    <div className="breakdown">
      <section className="panel">
        <h2>Applications<Link to="/timers">Set limits <ArrowUpRight/></Link></h2>
        {!apps.length && <div className="quiet"><AppWindow/>Use an app for a few seconds to see its time here.</div>}
        {apps.map(a=><Button className="ranking" key={a.id} onClick={()=>setApp(a)}>
          <AppIcon name={a.name} src={a.iconUrl} size="sm"/><span>{a.name}</span>
          <div className="meter"><i style={{width:100*a.timeSpentMs/total+'%'}}/></div>
          <b>{formatDuration(a.timeSpentMs)}</b>
        </Button>)}
      </section>
      <section className="panel">
        <h2>Websites<Link to="/web-activity">Web activity <ArrowUpRight/></Link></h2>
        {!sites.length && <Link className="quiet" to="/architecture"><Globe/>Connect Chrome or Edge to see website time.<ArrowUpRight/></Link>}
        {sites.slice(0,6).map(t=><Button className="ranking" key={t.url+t.parent.id} onClick={()=>setApp(t.parent)}>
          <Globe/><span>{t.url}</span><div className="meter"><i style={{width:100*t.timeSpentMs/Math.max(1,web)+'%'}}/></div>
          <b>{formatDuration(t.timeSpentMs)}</b>
        </Button>)}
      </section>
    </div>
    {insights && !index && <AtAGlance apps={apps} totalTimeMs={total}/>}
    <Reflection key={day.date+(day.feelingLog || '')} day={day}/>
    {app && <AppDetailModal initialDate={day.date} app={app} history={data} onClose={()=>setApp(null)}/>}
    {share && <DailyShareModal apps={apps} totalTimeMs={total} date={day.fullDate} onClose={()=>setShare(false)}/>}
  </div>
}
