import { useId } from 'react'

export function Horizon() {
  const id = useId()
  return <svg aria-hidden="true" className="horizon" viewBox="0 0 880 300" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id={id+"sky"} cx="75%" cy="50%" r="72%">
        <stop stopColor="#fac698"/><stop offset=".34" stopColor="#719e91"/><stop offset=".78" stopColor="#275560"/><stop offset="1" stopColor="#122f3c"/>
      </radialGradient>
      <linearGradient id={id+"shade"}><stop stopColor="#0c2734" stopOpacity=".84"/><stop offset=".72" stopColor="#163e42" stopOpacity="0"/></linearGradient>
    </defs>
    <rect width="880" height="300" fill={"url(#"+id+"sky)"}/>
    <g className="sun"><circle cx="655" cy="135" r="51" fill="#fff2cb"/>
      {[68,94,127,165].map(r=><circle key={r} cx="655" cy="135" r={r} fill="none" stroke="#fff4ca" opacity=".27"/>)}</g>
    {['#497774','#346464','#214c54','#143c46','#102f3c'].map((fill,i)=>
      <g key={i} transform={'translate(0 '+(i*28)+')'}>
        <path fill={fill} d={'M0 88 Q220 '+(285-i*36)+' 420 158 T690 '+(165-i*9)+' Q750 '+(185-i*14)+' 880 86 V300 H0Z'}/>
        {Array.from({length:7},(_,j)=><path key={j} transform={'translate(0 '+j*4+')'} fill="none" opacity=".17" stroke="#ade6cc" strokeWidth=".8" d={'M0 88 Q220 '+(285-i*36)+' 420 158 T690 '+(165-i*9)+' Q750 '+(185-i*14)+' 880 86'}/>)}
      </g>)}
    <rect width="880" height="300" fill={"url(#"+id+"shade)"}/>
  </svg>
}
