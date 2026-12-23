import { Lens } from './Lens'
import { motion, useReducedMotion } from 'motion/react'
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  Moon,
  CalendarDays,
  BookOpen,
  Globe,
  ArrowUpCircle,
  PanelLeft,
  User,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { ThemeToggle } from './ThemeToggle';
type UpdateUiState = 'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date' | 'error';

export function Sidebar({ isOpen, toggleSidebar }: { isOpen: boolean; toggleSidebar: () => void }) {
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
    { path: '/', label: 'Overview', icon: LayoutDashboard },
    { path: '/web-activity', label: 'Web activity', icon: Globe },
    { path: '/timers', label: 'Daily limits', icon: Clock },
    { path: '/bedtime-focus', label: 'Focus & rest', icon: Moon },
    { path: '/recap', label: '30-day review', icon: CalendarDays },
    { path: '/architecture', label: 'Tracking guide', icon: BookOpen },
    { path: '/profile', label: 'Profile', icon: User },
  ] as const;

  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  const selected = items.findIndex(item => item.path === pathname)
  return <aside className={'rail glass '+(isOpen?'':'compact')}>
    <div className="brand"><img src="/Favicon.svg" width="35" alt=""/>{isOpen && 'Dayarc'}</div>
    <button onClick={toggleSidebar} title="Toggle sidebar"><PanelLeft size={17}/>{isOpen && 'Collapse'}</button>
    <nav>
      {selected >= 0 && <motion.div className="nav-selector" initial={false}
        animate={{y:selected*44}} transition={reduced ? {duration:0} : {type:'spring',stiffness:460,damping:34}}>
        <Lens radius={14}/>
      </motion.div>}
      {items.map(({path,label,icon:Icon})=>
      <NavLink key={path} end to={path} title={label}><Icon size={18}/>{isOpen && label}</NavLink>)}</nav>
    <div className="mt-auto"/>
    {window.clarityUpdater && <button title={updateState==='error'?updateError || 'Retry':updateLabel[updateState]}
      onClick={handleUpdateClick} disabled={['checking','downloading'].includes(updateState)}
      className={updateState==='ready'?'active':''}>
      <ArrowUpCircle size={18}/>{isOpen && updateLabel[updateState]}</button>}
    <ThemeToggle showLabel={isOpen} className="border-none"/>
  </aside>
}
