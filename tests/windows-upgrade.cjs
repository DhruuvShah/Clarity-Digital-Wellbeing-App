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
  const latest = await fetch('https://api.github.com/repos/' + repo.owner + '/' + repo.repo + '/releases/latest')
  assert.equal(latest.status, 200)
  const release = await latest.json()
  const expected = release.tag_name.replace(/^v/, '')
  const assets = release.assets.map(a => a.name)
  for (const name of ['Dayarc-Setup.exe', 'Dayarc-Setup.exe.blockmap', 'latest.yml', 'Dayarc-Extension.zip']) {
    assert(assets.includes(name), 'Missing ' + name)
  }
  const directory = path.join(process.env.LOCALAPPDATA, 'Programs', 'dayarc')
  const executablePath = path.join(directory, 'Dayarc.exe')
  const app = await _electron.launch({ executablePath, timeout: 45000 })
  app.process().stderr.on('data', text => {
    const line = String(text).split('\n')[0]
    if (/updater|download|error/i.test(line)) console.log(line.slice(0,250))
  })
  const previousPid = app.process().pid
  const page = await app.firstWindow()
  page.on('pageerror', error => console.error(error.message))
  assert.equal(await app.evaluate(({ app }) => app.getVersion()), '1.2.0')
  await page.locator('input').first().waitFor()
  const origin = new URL(page.url()).origin
  await page.goto(origin + '/register')
  for (const [i, value] of ['Upgrade test','upgrade@example.test',crypto.randomUUID()].entries()) {
    await page.locator('input').nth(i).fill(value)
  }
  await page.locator('form button[type=submit]').click()
  await page.getByText('Launch Dayarc', {exact:true}).click()
  console.log('Waiting for automatic download of', expected)
  const ready = page.getByRole('button', {name:'Restart to Update'})
  await ready.waitFor({timeout:180000}).catch(async error => {
    console.log('Update control', await page.locator('.rail button').allTextContents())
    throw error
  })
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
      'Get-Process -Name Dayarc -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -ExpandProperty Id; exit 0'
    ], {encoding:'utf8', windowsHide:true}).trim()
    if (!pid || Number(pid) === previousPid) continue
    const manifest = JSON.parse(asar.extractFile(path.join(directory,'resources','app.asar'),'package.json').toString())
    assert.equal(manifest.version, expected)
    const health = await fetch(origin+'/api/health').catch(()=>null)
    if (!health?.ok || (await health.json()).service !== 'dayarc') continue
    console.log('Verified restart and local service', {previousPid, pid, version:manifest.version})
    return
  }
  throw Error('No healthy restarted Dayarc window')
}

upgrade().catch(err => {console.error(err); process.exit(1)})
