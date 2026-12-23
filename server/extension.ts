import { Router } from 'express'
import { createHash } from 'node:crypto'
import { getActiveUserId } from './auth.js'
import { isMongoConnected } from './db.js'
import { appFor, changeDay, dateKey } from './store.js'

export const extensionRouter = Router()
const account = (id: string) => createHash('sha256').update(id).digest('hex')

extensionRouter.use((req, res, next) => {
  if (!/^chrome-extension:\/\/[a-p]{32}$/.test(req.headers.origin || '')) return res.sendStatus(403)
  if (!isMongoConnected()) return res.sendStatus(503)
  if (!getActiveUserId()) return res.sendStatus(401)
  next()
})

extensionRouter.post('/session', (_, res) => res.json({account: account(getActiveUserId()!)}))

extensionRouter.post('/track', async (req, res) => {
  const userId = getActiveUserId()!
  const { id, browser, domain, bytes, ms, day, owner } = req.body || {}
  if (owner !== account(userId)) return res.sendStatus(409)
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id) ||
      !['chrome','msedge'].includes(browser) ||
      typeof domain !== 'string' || !/^[a-z0-9._:[\]-]{1,253}$/i.test(domain) ||
      !Number.isSafeInteger(bytes) || bytes < 0 || !Number.isSafeInteger(ms) ||
      ms < 0 || ms > 86400000 || !(ms || bytes) ||
      typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      dateKey(new Date(day+'T12:00:00')) !== day || day > dateKey()) return res.sendStatus(400)
  try {
    await changeDay(userId, day, record => {
      if (record.reports.includes(id)) return
      record.reports.push(id)
      // Keep receipts for the lifetime of the day. An offline browser can
      // retry an acknowledged report after thousands of intervening writes.
      const app = appFor(record, browser === 'chrome' ? 'Google Chrome' : 'Microsoft Edge', browser)
      app.category = 'Web Browser'
      app.tabs ??= []
      let tab = app.tabs.find(t => t.url === domain)
      if (!tab) {
        tab = {url:domain, name:domain, iconUrl:'', timeSpentMs:0}
        app.tabs.push(tab)
      }
      tab.timeSpentMs += ms
      tab.dataUsageBytes = (tab.dataUsageBytes || 0) + bytes
    })
    res.status(204).end()
  } catch (error) {
    console.error('Report failed', error)
    res.sendStatus(503)
  }
})
