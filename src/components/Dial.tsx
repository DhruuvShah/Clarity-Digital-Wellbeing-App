import { useId } from 'react'
import { formatDuration } from '../lib/data'

export function Dial({value,limit,timer,active=false}:{value:number;limit:number;timer?:string;active?:boolean}) {
  const id=useId()
  const fraction=Math.min(1,Math.max(0,value/limit))
  const degrees=290*fraction
  const hours=Math.floor(value/3600000)
  const minutes=Math.floor(value/60000)%60
  return <div className="dial" aria-label={timer || formatDuration(value)+' of '+formatDuration(limit)}>
    <svg viewBox="0 0 380 350" aria-hidden="true">
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x2="0" y1="-162" y2="-126">
        <stop stopColor="#ffbd74"/><stop offset="1" stopColor="#ff511b"/>
      </linearGradient></defs>
      <g transform="translate(190 185)">
        {Array.from({length:117},(_,i)=>{
          const on = i/116 < fraction
          return <g key={i} transform={'rotate('+(-145+i*2.5)+')'}>
            <line x1="0" x2="0" y1="-162" y2={i%4===0?-127:-136} strokeWidth="3.7"
              strokeLinecap="round" stroke={on?'url(#'+id+')':'var(--ticks)'} className={on?'lit':''}/>
            {i%4===0 && <circle cy="-174" r="1.35" fill="var(--text-muted)"/>}
          </g>
        })}
        <g className="pointer" style={{transform:'rotate('+(-145+degrees)+'deg)'}}>
          <path d="M-5 -179L5 -179L0 -169Z" fill="var(--fire)"/>
          <rect x="-2.5" y="-164" width="5" height="39" rx="2.5" fill="var(--fire)"/>
        </g>
      </g>
    </svg>
    <div className="dial-face">
      <span className="kicker">{timer?active?'Remaining':'Session':'Screen time'}</span>
      <strong>{timer || (value>0 && value<60000 ? <>{Math.ceil(value/1000)}<small>s</small></> : <>{hours}<small>h</small> {minutes}<small>m</small></>)}</strong>
      <span>{timer?active?'In focus':'Ready to start':Math.round(value/limit*100)+'% of goal'}</span>
    </div>
  </div>
}
