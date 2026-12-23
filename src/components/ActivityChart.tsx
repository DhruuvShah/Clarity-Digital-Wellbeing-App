import { Button } from './Button'
import { useState } from 'react'
import { format } from 'date-fns'
import { Lens } from './Lens'
import type { DailyUsage } from '../lib/types'
import { formatDuration } from '../lib/data'

export function ActivityChart({days,index,select,web=false,initialPeriod}:{days:DailyUsage[];index:number;select:(i:number)=>void;web?:boolean;initialPeriod?:'30D'}) {
  const [span,change]=useState(initialPeriod || (web?'7D':'24H'))
  const [cursor,point]=useState<number|null>(null)
  const day=days[index]
  const hourly=span==='24H'
  const start=span==='7D'?Math.min(23,Math.floor(index/7)*7):0
  const series=hourly ? Array.from({length:24},(_,i)=>({
    label:String(i).padStart(2,'0')+':00',value:day.hours?.[i]||0,selected:index===0 && i===new Date().getHours(),id:i
  })) : days.slice(start,start+(span==='7D'?7:30)).reverse().map(d=>({
    label:format(d.fullDate,span==='7D'?'EEE':'d'),value:d.totalTimeMs,selected:d===day,id:days.indexOf(d)
  }))
  const peak=Math.max(...series.map(s=>s.value))
  const unit=hourly?60000:3600000
  const ceiling=Math.max(hourly?15:1, Math.ceil(peak/(unit*4)))*4*unit
  const hit=cursor===null?null:series[cursor]
  const hint=hit ? (hourly?hit.label:format(days[hit.id].fullDate,'MMM d'))+' · '+formatDuration(hit.value)
    :hourly?format(day.fullDate,'EEEE, MMM d'):format(days[series[0].id].fullDate,'MMM d')+' – '+format(days[start].fullDate,'MMM d')
  return <section className="plot">
    <div className="plot-head">
      <div><h2>{hourly?'Hourly activity':web?'Website time':'Screen time'}</h2><p>{hint}</p></div>
      <div className="segmented" role="group" aria-label="Chart period">
        {(web?['7D','30D']:['24H','7D','30D']).map(t=><Button key={t} aria-pressed={span===t} onClick={()=>{change(t);point(null)}}>
          <span>{t}</span></Button>)}
      </div>
    </div>
    <div className="bars" onMouseLeave={()=>point(null)}>
      {Array.from({length:5},(_,i)=><div key={i} className="gridline" style={{bottom:i*25+'%'}}>
        <span>{ceiling/unit*i/4}{hourly?'m':'h'}</span></div>)}
      {series.map((s,i)=>{
        const show=series.length===7 || i%(hourly?4:5)===0 || i===series.length-1
        const visibleValue=s.value>0
        const label=(hourly?s.label:format(days[s.id].fullDate,'MMM d'))+' · '+formatDuration(s.value)
        return <Button chart key={span+i} className={s.selected?'selected':''} aria-label={label}
          onFocus={()=>point(i)} onBlur={()=>point(null)} onMouseEnter={()=>point(i)}
          onClick={()=>{point(i); if(!hourly)select(s.id)}}>
          <i style={{height:s.value/ceiling*100+'%',minHeight:visibleValue?5:2}}><Lens radius={5} strength={3}/></i>
          {show && <span>{hourly?s.label.slice(0,2):s.label}</span>}
        </Button>
      })}
      {!peak && <div className="chart-empty">{hourly && day.totalTimeMs>0?'Hourly detail starts with Takt 1.3':web?'No website time recorded':'No screen time recorded'}</div>}
    </div>
  </section>
}
