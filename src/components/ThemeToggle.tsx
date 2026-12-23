import { Button } from './Button'
import { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'
export function ThemeToggle() {
  const [dark,set] = useState(document.documentElement.classList.contains('dark'))
  useEffect(()=>{
    document.documentElement.classList.toggle('dark',dark)
    localStorage.setItem('theme',dark?'dark':'light')
    window.clarityWindow?.setTitleBarOverlay(dark
      ? {color:'#121214',symbolColor:'#eeeeed'}
      : {color:'#f6f5f2',symbolColor:'#19191a'})
  },[dark])
  return <Button role="switch" aria-checked={dark} aria-label="Dark mode" className="tool"
    onClick={()=>set(!dark)} title={dark?'Light mode':'Dark mode'}>
    {dark?<Sun/>:<Moon/>}
  </Button>
}
