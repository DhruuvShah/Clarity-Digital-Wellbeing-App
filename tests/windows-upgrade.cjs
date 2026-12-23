// Only run on a disposable, clean Windows runner. This test installs an update.
const assert = require('node:assert/strict')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { setTimeout: delay } = require('node:timers/promises')
const { _electron } = require('playwright-core')
const asar = require('@electron/asar')

async function upgrade() {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
  const repo = require('../package.json').build.publish
  const expected = require('../package.json').version
  const draft = process.env.DRAFT_FEED === 'true'
  let assets, feed
  if (draft) {
    const fs = require('node:fs')
    const dir = path.join(process.env.RUNNER_TEMP,'feed')
    assets = fs.readdirSync(dir)
    feed = require('node:http').createServer((req,res)=>{
      const name = new URL(req.url,'http://localhost').pathname.slice(1)
      if (!assets.includes(name)) return res.writeHead(404).end()
      const file = path.join(dir,name)
      res.writeHead(200, {'Content-Length':fs.statSync(file).size})
      fs.createReadStream(file).pipe(res)
    })
    await new Promise(done=>feed.listen(8123,'127.0.0.1',done))
  } else {
    const latest = await fetch('https://api.github.com/repos/' + repo.owner + '/' + repo.repo + '/releases/latest')
    assert.equal(latest.status, 200)
    const release = await latest.json()
    assert.equal(release.tag_name,'v'+expected)
    assets = release.assets.map(a => a.name)
  }
  for (const name of ['Takt-Setup.exe', 'Takt-Setup.exe.blockmap', 'latest.yml', 'Takt-Extension.zip']) {
    assert(assets.includes(name), 'Missing ' + name)
  }
  const directory = path.join(process.env.LOCALAPPDATA, 'Programs', 'dayarc')
  const executablePath = path.join(directory, 'Takt.exe')
  const app = await _electron.launch({ executablePath, timeout: 45000 })
  app.process().stderr.on('data', text => {
    const line = String(text).split('\n')[0]
    if (/updater|download|error/i.test(line)) console.log(line.slice(0,250))
  })
  const previousPid = app.process().pid
  const page = await app.firstWindow()
  page.on('pageerror', error => console.error(error.message))
  assert.equal(await app.evaluate(({ app }) => app.getVersion()), '1.3.2')
  await page.locator('input').first().waitFor()
  const origin = new URL(page.url()).origin
  await page.goto(origin + '/register')
  for (const [i, value] of ['Upgrade test','upgrade@example.test',crypto.randomUUID()].entries()) {
    await page.locator('input').nth(i).fill(value)
  }
  await page.locator('form button[type=submit]').click()
  await page.getByText('Launch Takt', {exact:true}).click()
  // Wait for onboarding and the first dashboard effects, then commit the
  // daily goal through the installed Takt UI before taking the baseline.
  await page.locator('.goal-link').click()
  await page.getByLabel('Daily goal in hours').fill('4')
  const token = await page.evaluate(()=>localStorage.getItem('clarity_auth_token'))
  assert(token)
  const auth = {Authorization:'Bearer '+token,'Content-Type':'application/json'}
  async function read(url) {
    const response = await fetch(origin+'/api/'+url,{headers:auth})
    assert.equal(response.status,200,url)
    return response.json()
  }
  const {user} = await read('auth/me')
  const settings = {
    [user.id+'-goal']:'14400000', [user.id+'-apps']:'{"chrome":900000}',
    [user.id+'-web']:'{"example.org":360000}', [user.id+'-bedtime']:'22:35'
  }
  await page.waitForFunction(id=>localStorage.getItem(id+'-goal')==='14400000',user.id)
  await page.evaluate(values=>{
    for(const [key,value] of Object.entries(values)) {
      if(!key.endsWith('-goal')) localStorage.setItem(key,value)
    }
  },settings)
  const preferences = async window=>window.evaluate(keys=>Object.fromEntries(
    keys.map(k=>[k,localStorage.getItem(k)])), Object.keys(settings))
  assert.deepEqual(await preferences(page),settings)
  const day = new Date(Date.now()-86400000).toLocaleDateString('sv-SE')
  const log = crypto.randomUUID()
  const saved = await fetch(origin+'/api/usage/feeling-log',{
    method:'POST', headers:auth,body:JSON.stringify({dateKey:day,log})
  })
  assert.equal(saved.status,200)
  const extension = (url,body)=>fetch(origin+'/api/extension/'+url,{
    method:'POST', headers:{Origin:'chrome-extension://'+'a'.repeat(32),'Content-Type':'application/json'},
    body:JSON.stringify(body || {})
  })
  const {account} = await (await extension('session')).json()
  assert(account)
  const report = {id:crypto.randomUUID(), owner:account, domain:'example.org',
    day, browser:'chrome', bytes:123456, ms:45000}
  assert.equal((await extension('track',report)).status,204)
  const history = async ()=>(await read('usage/history')).history.find(row=>row.feelingLog===log)
  const before = await history()
  assert.equal(before.apps.find(a=>a.id==='chrome').tabs[0].timeSpentMs,45000)
  console.log('Verified Takt 1.3.2 with saved profile, log, browser history and preferences')
  console.log('Waiting for automatic download of', expected)
  const ready = page.getByRole('button', {name:'Restart to Update'})
  await ready.waitFor({timeout:180000}).catch(async error => {
    console.log('Update control', await page.locator('.tools button').allTextContents())
    throw error
  })
  assert.deepEqual(await preferences(page),settings)
  console.log('Update downloaded. Requesting restart.')
  const closed = app.waitForEvent('close', {timeout:60000})
  await ready.click({noWaitAfter:true}).catch(err => {
    if (!page.isClosed()) throw err
  })
  await closed
  // The new instance is launched by NSIS, independently of the test driver.
  for (let i = 0; i < 60; i++) {
    await delay(2000)
    const pid = execFileSync('powershell.exe', ['-NoProfile', '-Command',
      'Get-Process -Name Takt -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -ExpandProperty Id; exit 0'
    ], {encoding:'utf8', windowsHide:true}).trim()
    if (!pid || Number(pid) === previousPid) continue
    const manifest = JSON.parse(asar.extractFile(path.join(directory,'resources','app.asar'),'package.json').toString())
    assert.equal(manifest.version, expected)
    const bundled = path.join(directory,'resources','Takt-Extension')
    assert.equal(require(path.join(bundled,'manifest.json')).version,expected)
    for(const file of ['background.js','popup.js','popup.html','glass.js','glass.css','geist.woff2']) {
      assert(require('node:fs').existsSync(path.join(bundled,file)),file)
    }
    console.log('Verified packaged browser extension',expected)
    const health = await fetch(origin+'/api/health').catch(()=>null)
    if (!health?.ok || (await health.json()).service !== 'dayarc') continue
    // Only the restarted renderer can restore the active account before our first /me call.
    const session = await extension('session')
    if (!session.ok) continue
    assert.equal((await session.json()).account,account)
    assert.deepEqual((await read('auth/me')).user,user)
    assert.deepEqual(await history(),before)
    assert.equal((await extension('track',report)).status,204)
    assert.deepEqual(await history(),before)
    console.log('Verified restored login, profile, log, web time, bytes and duplicate protection')
    console.log('Verified restart and local service', {previousPid, pid, version:manifest.version})
    execFileSync('powershell.exe',['-NoProfile','-Command',
      '(Get-Process -Id '+Number(pid)+').CloseMainWindow(); Wait-Process -Id '+Number(pid)+' -Timeout 30 -ErrorAction SilentlyContinue; exit 0'
    ],{windowsHide:true})
    const reopened = await _electron.launch({executablePath:path.join(directory,'Takt.exe'),timeout:45000})
    const dashboard = await reopened.firstWindow()
    await dashboard.locator('.dial').first().waitFor()
    const values = await preferences(dashboard)
    assert.deepEqual(values,settings)
    console.log('Verified dashboard, daily goal, app and site limits and bedtime after second launch')
    await reopened.close()
    feed?.close()
    return
  }
  throw Error('No healthy restarted Takt window')
}

upgrade().catch(err => {console.error(err); process.exit(1)})
