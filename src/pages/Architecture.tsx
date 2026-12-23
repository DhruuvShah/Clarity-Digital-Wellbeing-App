import { Button } from '../components/Button'
import { useEffect, useState } from 'react'
export function Architecture() {
  const [folder,show] = useState('')
  const [storage,setStorage] = useState('Checking storage…')
  useEffect(()=>{fetch('/api/health').then(r=>r.json()).then(h=>setStorage(h.local?
    'This installation saves profiles and activity in a local SQLite database under your Windows user profile.':
    'This installation uses a configured MongoDB database. Activity leaves this PC when the database is remote.')).catch(()=>setStorage('Storage unavailable'))},[])
  return <div className="overview space-y-5">
    <h1>Tracking guide</h1>
    <section className="panel space-y-3"><h2>Connect Chrome or Edge</h2>
      <p>Disable any older copy. Open chrome://extensions or edge://extensions, enable Developer mode, choose Load unpacked and select the Takt-Extension folder below. Do this once. Future desktop updates replace those files and the extension checks for changes every 30 seconds.</p>
      {window.clarityWindow && <Button className="chip" onClick={async()=>{
        try {show(await window.clarityWindow!.openExtensionFolder())}
        catch {show('Could not open the folder. Look under resources in your Takt installation.')}
      }}>Open extension folder</Button>}
      {folder && <p className="break-all" role="status">{folder}</p>}
      <p>Connect while signed in once. If Takt closes, the extension saves website reports in your browser and retries every 30 seconds when both are running. Only the matching profile receives them. Signing out pauses tracking once detected. Browser only keeps private daily totals separate from sync.</p>
    </section>
    <section className="panel space-y-3"><h2>How Takt counts time</h2>
      <p>Takt checks the foreground Windows app every five seconds. It skips its own window and pauses after one minute without input. Focus changes count entries into an app, including returns to an open window.</p>
      <p>Website time covers the focused tab. The extension sends hostnames and totals every 30 seconds. Estimates exclude cached responses and downloads without declared sizes. Private windows and internal pages are excluded.</p>
      <p>Website time is measured independently and never added to desktop time. Network time counts samples with an established TCP connection, including background connections.</p>
    </section>
    <section className="panel"><h2>Your data</h2>{storage} The overview covers the past 30 days. Use Profile to erase your activity.</section>
  </div>
}
