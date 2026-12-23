import {format, isSameDay, subDays} from 'date-fns'
import type {DailyUsage} from './types'

export function lastMonth(history:DailyUsage[], web=false):DailyUsage[] {
  const now=new Date()
  return Array.from({length:30},(_,i)=>{
    const fullDate=subDays(now,i)
    const day=history.find(item=>isSameDay(item.fullDate,fullDate))
    if (!day) return {fullDate,date:format(fullDate,'MMM d'),apps:[],totalTimeMs:0}
    if(!web) return day
    return {...day,totalTimeMs:day.apps.flatMap(a=>a.tabs||[]).reduce((sum,t)=>sum+t.timeSpentMs,0)}
  })
}
