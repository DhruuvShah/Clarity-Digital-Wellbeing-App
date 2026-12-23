import { test } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('offline accounts, history, duplicate reports, concurrent samples and resets', async t => {
  delete process.env.MONGO_DB_URI
  process.env.CLARITY_USER_DATA_DIR = mkdtempSync(join(tmpdir(),'dayarc-test-'))
  const {accounts, changeDay, dateKey, historyFor, clearUsage, appFor} = await import('../server/store')
  const {setActiveUserId} = await import('../server/auth')
  const {extensionRouter} = await import('../server/extension')
  const user = await accounts.create({name:'Test',email:'test@example.test',passwordHash:'unused'})
  const id = String(user._id)
  assert.equal((await accounts.findById(id)).name,'Test')
  const today = dateKey()
  const old = new Date()
  old.setDate(old.getDate()-31)
  await changeDay(id,dateKey(old),day=>{day.totalTimeMs=999})
  const server = express().use(express.json()).use(extensionRouter).listen(0,'127.0.0.1')
  t.after(()=>{server.close()})
  await once(server,'listening')
  const address = server.address()
  assert(address && typeof address !== 'string')
  const post = (route:string,body={},origin='chrome-extension://'+'a'.repeat(32)) =>
    fetch('http://127.0.0.1:'+address.port+'/'+route,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await post('session')).status,401)
  setActiveUserId(id)
  assert.equal((await post('session',{},'https://example.test')).status,403)
  const owner = (await (await post('session')).json()).account
  const report = {owner,day:today,id:randomUUID(),browser:'chrome',domain:'a.example.test',bytes:400,ms:8000}
  assert.equal((await post('track',{...report,bytes:-1})).status,400)
  await Promise.all([
    ...Array.from({length:6},async()=>assert.equal((await post('track',report)).status,204)),
    ...Array.from({length:3},()=>changeDay(id,today,day=>{
      appFor(day,'Chrome').timeSpentMs+=5000
      day.totalTimeMs+=5000
    }))
  ])
  assert.equal((await post('track',{...report,id:randomUUID(),bytes:0,ms:1500})).status,204)
  // Simulate a lost acknowledgment followed by a busy day and a very late retry.
  await changeDay(id,today,day=>{
    day.reports.push(...Array.from({length:2050},()=>randomUUID()))
  })
  const next = {...report,id:randomUUID(),domain:'later.example.test',ms:100,bytes:0}
  assert.equal((await post('track',next)).status,204)
  assert.equal((await post('track',report)).status,204)
  const days=await historyFor(id)
  assert.equal(days.length,1)
  assert.equal(days[0].apps.length,1)
  assert.equal(days[0].totalTimeMs,15000)
  assert.equal(days[0].apps[0].tabs?.[0].dataUsageBytes,400)
  assert.equal(days[0].apps[0].tabs?.[0].timeSpentMs,9500)
  setActiveUserId('other')
  assert.equal((await post('track',report)).status,409)
  await clearUsage(id,true)
  const [cleared] = await historyFor(id)
  assert.deepEqual(cleared.apps[0].tabs,[])
  assert.equal(cleared.apps[0].timeSpentMs,15000)
  await clearUsage(id)
  assert.deepEqual(await historyFor(id),[])
})
