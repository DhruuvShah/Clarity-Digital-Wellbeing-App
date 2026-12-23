import { Button } from './Button'
import { Lens } from './Lens'
import { motion, useReducedMotion } from 'motion/react'
import { NavLink, useLocation } from 'react-router-dom';
import { ChartNoAxesCombined, Globe, SlidersHorizontal, Timer, CalendarRange, CircleHelp, Download, RefreshCw, UserRound } from 'lucide-react'
import { Wordmark } from './Identity'
import { useState, useEffect } from 'react';
import { ThemeToggle } from './ThemeToggle';
type UpdateUiState = 'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date' | 'error';

export function Topbar() {
  const [updateState, setUpdateState] = useState<UpdateUiState>('idle');
  const [updatePercent, setUpdatePercent] = useState(0);
  const [updateError, setUpdateError] = useState<string | null>(null);
  useEffect(() => {
    if (!window.clarityUpdater) return;
    const remove = window.clarityUpdater.onStatus((status) => {
      if (status.state === 'checking') {
        setUpdateState('checking');
      } else if (status.state === 'available') {
        setUpdateState('downloading');
        setUpdatePercent(0);
      } else if (status.state === 'downloading') {
        setUpdateState('downloading');
        setUpdatePercent(status.percent || 0);
      } else if (status.state === 'downloaded') {
        setUpdateState('ready');
      } else if (status.state === 'not-available') {
        setUpdateState('up-to-date');
      } else if (status.state === 'error') {
        setUpdateState('error');
        setUpdateError(status.message || 'Unknown error');
      }
    });
    window.clarityUpdater.checkForUpdates()
    const interval = setInterval(() => window.clarityUpdater?.checkForUpdates(), 4*60*60*1000)
    return () => { clearInterval(interval); remove() }
  }, []);

  const handleUpdateClick = () => {
    if (!window.clarityUpdater) return;
    if (updateState === 'ready') {
      window.clarityUpdater.installUpdate();
      return;
    }
    if (updateState === 'checking' || updateState === 'downloading') return;
    setUpdateState('checking');
    window.clarityUpdater.checkForUpdates();
  };

  const updateLabel: Record<UpdateUiState, string> = {
    idle: 'Check for updates',
    checking: 'Checking...',
    downloading: `Downloading... ${updatePercent}%`,
    ready: 'Restart to Update',
    'up-to-date': 'Up to Date',
    error: updateError?.includes('No published release') ? 'Check for updates' : 'Retry update',
  };

  const items = [
    ['/', 'Activity', ChartNoAxesCombined],
    ['/web-activity', 'Web', Globe],
    ['/timers', 'Limits', SlidersHorizontal],
    ['/bedtime-focus', 'Focus', Timer],
    ['/recap', 'Review', CalendarRange],
  ] as const
  const {pathname}=useLocation()
  const reduced=useReducedMotion()
  const busy=['checking','downloading'].includes(updateState)
  const ready=updateState==='ready'
  return <header className="topbar">
    <NavLink className="home-link" title="Overview" to="/"><Wordmark/></NavLink>
    <nav aria-label="Main">
      {items.map(([to,label,Icon])=><NavLink key={to} end to={to}>
        {to===pathname && <motion.span className="tab-lens" layoutId="selected"
          transition={reduced?{duration:0}:{type:'spring',stiffness:475,damping:36}}>
          <Lens strength={9}/>
        </motion.span>}
        <Icon/>{label}
      </NavLink>)}
    </nav>
    <div className="tools">
      {window.clarityUpdater && <Button className={'tool update '+(ready?'ready':'')} title={updateState==='error'?updateError || 'Retry':updateLabel[updateState]}
        aria-label={updateLabel[updateState]} onClick={handleUpdateClick} disabled={busy}>
        {busy?<RefreshCw className="animate-spin"/>:<Download/>}
        {(ready || updateState==='downloading') && <span>{updateLabel[updateState]}</span>}
      </Button>}
      <ThemeToggle/>
      <NavLink className="tool" to="/architecture" title="Connect extension and get help"><Lens strength={6}/><CircleHelp/></NavLink>
      <NavLink className="tool profile-link" to="/profile" title="Profile and settings"><Lens strength={6}/><UserRound/></NavLink>
    </div>
  </header>
}
