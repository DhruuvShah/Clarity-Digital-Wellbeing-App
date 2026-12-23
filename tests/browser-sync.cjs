// Run after npm run build with playwright-core available and CHROME_PATH set
// to a Chromium test binary. Only a temporary browser profile is used.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {fork}=require('node:child_process')
const {setTimeout:delay}=require('node:timers/promises')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'takt-restart-'))
const ext=path.join(dir,'extension')
const base='http://127.0.0.1:19309/api/'
const account={email:'sync@example.test',password:crypto.randomUUID(),name:'Sync test'}
let server,ctx,worker,token

async function start(){
  server=fork(path.resolve('dist/server.cjs'),[],{env:{...process.env,CLARITY_USER_DATA_DIR:dir,MONGO_DB_URI:'',NODE_ENV:'production',PORT:'19309'}})
  const [info]=await once(server,'message')
  assert.equal(info.port,19309)
}
async function auth(method,user=account){
  const res=await fetch(base+'auth/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(user)})
  assert(res.ok)
  token=(await res.json()).token
}
async function history(){
  const res=await fetch(base+'usage/history',{headers:{authorization:'Bearer '+token}})
  return (await res.json()).history.flatMap(d=>d.apps.flatMap(a=>a.tabs||[]))
}
async function open(){
  ctx=await chromium.launchPersistentContext(path.join(dir,'profile'),{executablePath:process.env.CHROME_PATH,headless:true,
    args:['--disable-extensions-except='+ext,'--load-extension='+ext]})
  worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
}
const state=()=>worker.evaluate(async()=>await writes)
async function waitFor(check){
  for(let i=0;i<100;i++){
    if(await check(await state()))return
    await delay(500)
  }
  throw Error('Timed out waiting for '+check+' '+JSON.stringify(await state()))
}
async function visit(domain){
  const page=await ctx.newPage()
  await page.route('https://'+domain+'/**',r=>r.fulfill({contentType:'text/html',body:'offline test',headers:{'content-length':'12'}}))
  await page.goto('https://'+domain+'/')
  await page.bringToFront()
  await worker.evaluate(()=>sample())
  await delay(1200)
  await page.close()
  await worker.evaluate(()=>sample())
}
async function run(){
  fs.cpSync('browser-extension',ext,{recursive:true})
  // Isolate discovery from other running Takt instances. Simulate an active
  // desktop even on a locked CI runner, and allow losing a single response.
  const bg=path.join(ext,'background.js')
  fs.writeFileSync(bg,`
    chrome.idle.queryState=async()=>'active'
    const originalFetch=globalThis.fetch
    globalThis.fetch=async(url,options)=>{
      const res=await originalFetch(url,options)
      if(globalThis.drop && url.endsWith('/track') && res.status===204){
        globalThis.drop=false
        throw Error('Simulated connection loss after commit')
      }
      return res
    }
  `+fs.readFileSync(bg,'utf8').replace('Array.from({length:11},(_,i)=>connect(3000+i))','[connect(19309)]'))
  // Fresh browser with no running desktop and no previous account.
  await open()
  await waitFor(s=>s.status==='Saved offline')
  await visit('first.example')
  const first=(await state()).pending.find(r=>r.domain==='first.example')
  assert(first?.ms>0 && first.bytes===12 && first.owner===null)
  await ctx.close()
  await open()
  await waitFor(s=>s.status==='Saved offline')
  assert.deepEqual((await state()).pending.find(r=>r.id===first.id),first)
  await start()
  await auth('register')
  // Allow the normal alarm to deliver the unassigned record with no popup.
  await waitFor(async()=> (await history()).some(t=>t.url==='first.example'))
  await waitFor(s=>s.status==='Connected' && !s.queue.length)
  const received=(await history()).filter(t=>t.url==='first.example')
  assert.equal(received.length,1)
  assert.equal(received[0].timeSpentMs,first.ms)
  assert.equal(received[0].dataUsageBytes,first.bytes)
  console.log('First-run offline capture, restart and automatic first sync passed')
  server.kill()
  await once(server,'exit')
  server=null
  await visit('offline.example')
  const report=(await state()).pending.find(r=>r.domain==='offline.example')
  assert(report?.ms>0 && report.bytes===12,JSON.stringify(report))
  await ctx.close()
  await open()
  await waitFor(s=>s.status==='Saved offline')
  assert.deepEqual((await state()).pending.find(r=>r.id===report.id),report)
  console.log('Unsent time and bytes survived a real browser restart')
  await start()
  await auth('register',{...account,email:'other@example.test'})
  await worker.evaluate(()=>sync())
  assert.deepEqual(await history(),[])
  await auth('login')
  await worker.evaluate(async()=>{globalThis.drop=true;await sync()})
  assert.equal((await state()).queue[0].id,report.id)
  const saved=await history()
  const offline=saved.find(t=>t.url==='offline.example')
  assert.equal(offline.timeSpentMs,report.ms)
  assert.equal(offline.dataUsageBytes,report.bytes)
  await ctx.close()
  await open()
  await waitFor(s=>s.status==='Connected' && !s.queue.length)
  assert.deepEqual(await history(),saved)
  console.log('Owner isolation and lost acknowledgment retry passed')
  const totals=(await state()).days
  assert(Object.values(totals)[0]?.ms>0)
  // Reproduce a pre-upgrade private archive without sending its contents.
  await worker.evaluate(()=>mutate(s=>{
    s.local=true
    s.owner='local'
    s.privateDays['2025-01-01']={ms:99999,bytes:300}
  }))
  await ctx.close()
  await open()
  await waitFor(s=>s.status==='Connected' && !s.local && s.owner!=='local')
  assert.deepEqual((await state()).days,totals)
  assert.equal((await state()).privateDays['2025-01-01'].ms,99999)
  assert.deepEqual(await history(),saved)
  const popup=await ctx.newPage()
  await popup.goto(worker.url().replace('background.js','popup.html'))
  await popup.getByText('Connected',{exact:true}).waitFor()
  assert.equal(await popup.locator('button').count(),0)
  await popup.locator('#day').fill('2025-01-01')
  await popup.getByText(/Earlier private totals/).waitFor()
  await popup.close()
  console.log('Single popup and private archive migration passed')
  server.kill()
  await once(server,'exit')
  server=null
  await visit('automatic.example')
  await start()
  await auth('login')
  await waitFor(async()=> (await history()).some(t=>t.url==='automatic.example'))
  console.log('Automatic alarm sync after desktop relaunch passed')
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
  await ctx?.close()
  if(server){server.kill();await once(server,'exit')}
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:5})
})
