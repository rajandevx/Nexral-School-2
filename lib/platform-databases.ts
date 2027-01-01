import { getConfiguredMongoDbName } from '@/lib/db/mongodb'

export const DEFAULT_DATABASE_ID = 'default'
export const DEFAULT_DATABASE_NAME = 'Primary Database'

export const DATABASE_NAME_RE = /^[a-z0-9][a-z0-9_-]{1,47}$/

export type PlatformDatabase = {
  id: string
  name: string
  mongoDbName: string
  createdAt: string
  createdBy: string
}

export type DatabaseView = PlatformDatabase & {
  isDefault: boolean
  schoolCount: number
}

function text(value: unknown, max = 120): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export function normalizePlatformDatabases(raw: unknown): PlatformDatabase[] {
  if (!Array.isArray(raw)) return []
  const seenIds = new Set<string>([DEFAULT_DATABASE_ID])
  const seenMongo = new Set<string>([getConfiguredMongoDbName()])
  const out: PlatformDatabase[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const id = text(rec.id, 48).toLowerCase()
    const mongoDbName = text(rec.mongoDbName, 48).toLowerCase()
    const name = text(rec.name, 60)
    if (!DATABASE_NAME_RE.test(id) || !DATABASE_NAME_RE.test(mongoDbName) || name.length < 2) continue
    if (seenIds.has(id) || seenMongo.has(mongoDbName)) continue
    seenIds.add(id)
    seenMongo.add(mongoDbName)
    out.push({
      id,
      name,
      mongoDbName,
      createdAt: text(rec.createdAt, 40),
      createdBy: text(rec.createdBy, 120),
    })
  }
  return out
}

export function slugifyDatabaseId(value: string, fallbackPrefix = 'db'): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 40)
  return slug.length >= 2 ? slug : `${fallbackPrefix}-${Date.now().toString(36)}`
}

export function getDefaultDatabase(): PlatformDatabase {
  return {
    id: DEFAULT_DATABASE_ID,
    name: DEFAULT_DATABASE_NAME,
    mongoDbName: getConfiguredMongoDbName(),
    createdAt: '',
    createdBy: 'Server',
  }
}

export function getDefaultMongoDbName(): string {
  return getConfiguredMongoDbName()
}
