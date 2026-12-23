import { memo } from 'react'

export function Wordmark() {
  return <span className="wordmark"><img src="/Favicon.svg" alt=""/>Takt</span>
}

// A continuous twist made of elliptical sections, drawn at display resolution.
export const Coil = memo(function Coil() {
  return <svg className="coil" viewBox="-340 -340 680 680" aria-hidden="true">
    <defs>
      <linearGradient id="section" x1="0" x2=".9" y1="0" y2="1">
        <stop stopColor="#ffe1ac"/><stop offset=".2" stopColor="#ff9457"/>
        <stop offset=".58" stopColor="#ff5119"/><stop offset="1" stopColor="#9f2105"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-26)">
      {Array.from({length:162},(_,i)=>{
        const a=i*Math.PI/81
        const twist=1.5*a
        const radius=185+25*Math.cos(3*a)
        const x=radius*Math.cos(a), y=radius*Math.sin(a)
        return <ellipse key={i} cx={x} cy={y} rx="110" ry="34"
          transform={'rotate('+(a+twist)*180/Math.PI+' '+x+' '+y+')'}
          fill="#341306" fillOpacity=".34" stroke="url(#section)" strokeWidth="2.9"/>
      })}
    </g>
  </svg>
})

export function EntryArt() {
  return <div className="entry-art">
    <Wordmark/><Coil/>
    <div className="entry-foot"><span>Screen time & focus</span><span>Windows</span></div>
  </div>
}
