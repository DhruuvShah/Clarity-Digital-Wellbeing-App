import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { DailyUsageModel, UserModel } from './db.js'
import type { DailyUsage, AppUsage } from '../src/lib/types.js'

let database: DatabaseSync | undefined
function local() {
  if (process.env.MONGO_DB_URI) return null
  if (!database) {
    const dir = process.env.CLARITY_USER_DATA_DIR || '.dayarc'
    mkdirSync(dir, { recursive: true })
    const db = new DatabaseSync(path.join(dir, 'activity.sqlite'))
    db.exec(`CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE,record TEXT);
      CREATE TABLE IF NOT EXISTS days(owner TEXT, day TEXT, record TEXT, PRIMARY KEY(owner, day));`)
    database = db
  }
  return database
}

function decode(row?: Record<string, unknown>) {
  return row && JSON.parse(String(row.record))
}

export const accounts = {
  findOne(filter: { email: string }) {
    const db = local()
    return db ? decode(db.prepare('SELECT record FROM accounts WHERE email=?').get(filter.email)) : UserModel.findOne(filter)
  },
  findById(id?: string) {
    const db = local()
    return db ? decode(db.prepare('SELECT record FROM accounts WHERE id=?').get(id!)) : UserModel.findById(id)
  },
  create(fields: { name: string, email: string, passwordHash: string }) {
    const db = local()
    if (!db) return UserModel.create(fields)
    const user = new UserModel(fields).toObject()
    db.prepare('INSERT INTO accounts VALUES (?,?,?)').run(String(user._id), fields.email, JSON.stringify(user))
    return user
  },
  save(user: any) {
    const db = local()
    if (!db) return user.save()
    db.prepare('UPDATE accounts SET record=? WHERE id=?').run(JSON.stringify(user), user._id)
  },
}

export function dateKey(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-')
}

type Day = DailyUsage & { dateKey: string, reports: string[] }
export function appFor(day: Day, name: string, id = name.toLowerCase()): AppUsage {
  const found = day.apps.find(a => a.id === id)
  if (found) return found
  const app = { id, name, category: 'Application', iconUrl: '', timeSpentMs: 0, openCount: 0, notifications: 0, tabs: [] }
  day.apps.push(app)
  return app
}

// Serialize read/modify/write across desktop polling, reports and resets.
let pending = Promise.resolve()
function serialize(action: () => Promise<void>) {
  const result = pending.then(action)
  pending = result.catch(() => {})
  return result
}

export function changeDay(userId: string, key: string, change: (day: Day) => void) {
  return serialize(async () => {
    const db = local()
    const filter = { userId, dateKey: key }
    const previous = db ? decode(db.prepare('SELECT record FROM days WHERE owner=? AND day=?').get(userId,key))
      : await DailyUsageModel.findOne(filter).lean()
    const fullDate = new Date(key + 'T00:00:00')
    const day: Day = previous || { ...filter, fullDate, date: fullDate.toLocaleDateString('en-US',{month:'short',day:'2-digit'}), totalTimeMs: 0, apps: [] }
    day.reports ??= []
    change(day)
    if (db) db.prepare('INSERT OR REPLACE INTO days VALUES (?,?,?)').run(userId, key, JSON.stringify(day))
    else await DailyUsageModel.replaceOne(filter, day, {upsert:true})
  })
}

export async function historyFor(userId: string): Promise<Day[]> {
  const db = local()
  const start = new Date()
  start.setDate(start.getDate()-29)
  const since = dateKey(start)
  if (db) return db.prepare('SELECT record FROM days WHERE owner=? AND day BETWEEN ? AND ? ORDER BY day').all(userId,since,dateKey()).map(decode)
  return await DailyUsageModel.find({userId,dateKey:{$gte:since,$lte:dateKey()}}).sort({dateKey:1}).lean() as unknown as Day[]
}

export function clearUsage(userId: string, webOnly = false) {
  return serialize(async () => {
    const db = local()
    if (!db) {
      if (webOnly) await DailyUsageModel.updateMany({userId}, {$set:{'apps.$[].tabs':[]}})
      else await DailyUsageModel.deleteMany({userId})
    } else if (!webOnly) db.prepare('DELETE FROM days WHERE owner=?').run(userId)
    else db.prepare(`UPDATE days SET record=json_set(record,'$.apps',
      json((SELECT json_group_array(json_set(value,'$.tabs',json('[]'))) FROM json_each(record,'$.apps')))) WHERE owner=?`).run(userId)
  })
}
