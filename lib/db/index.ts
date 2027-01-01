import { getTableName } from 'drizzle-orm'
import type { drizzle } from 'drizzle-orm/node-postgres'
import type { Pool } from 'pg'
import { cacheBumpNamespaces, type CacheNamespace } from '@/lib/cache/redis'
import {
  insertMockMediaBlob,
  insertMockPortalFile,
  mockDb,
  mockPool,
  readMockMediaBlob,
  readMockPortalFile,
  type InsertPortalFileInput,
  type StoredPortalFile,
} from './mock-db'
import {
  ensureMongoReady,
  insertMongoMediaBlob,
  insertMongoPortalFile,
  mongoDb,
  mongoPool,
  readMongoMediaBlob,
  readMongoPortalFile,
} from './mongodb'

type PortalDbGlobal = typeof globalThis & {
  __portalDbWarned?: boolean
  __mockBlobStore?: Map<string, { data: Uint8Array; contentType: string }>
}

const runtimeGlobal = globalThis as PortalDbGlobal

function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim())
}

function isProductionDeployment(): boolean {
  return process.env.VERCEL_ENV === 'production'
}

async function ensureActiveBackend(): Promise<'mongodb' | 'memory'> {
  if (isMongoConfigured()) {
    const ok = await ensureMongoReady()
    if (ok) return 'mongodb'
    if (isProductionDeployment()) {
      throw new Error('Database unavailable: production requires MongoDB and will not fall back to ephemeral storage.')
    }
  } else if (isProductionDeployment()) {
    throw new Error('MONGODB_URI is not configured for this production deployment.')
  }
  if (!runtimeGlobal.__portalDbWarned) {
    console.info('[EduSphere] Using local preview store (MongoDB unavailable or not configured).')
    runtimeGlobal.__portalDbWarned = true
  }
  return 'memory'
}

type DbLike = typeof mockDb

function namespacesForTable(table: unknown): CacheNamespace[] {
  try {
    const name = getTableName(table as never)
    switch (name) {
      case 'portal_schools':
        return ['schools']
      case 'portal_school_data':
        return ['schoolData', 'branding']
      case 'portal_accounts':
        return ['accounts', 'sessions']
      case 'portal_auth_sessions':
        return ['sessions']
      case 'portal_assignments':
        return ['assignments']
      default:
        return []
    }
  } catch {
    return []
  }
}

function trackTransactionNamespaces(tx: unknown, touched: Set<CacheNamespace>): unknown {
  return new Proxy(tx as Record<string | symbol, unknown>, {
    get(target, prop) {
      const value = target[prop]
      if (typeof value !== 'function') return value
      if (prop === 'insert' || prop === 'update' || prop === 'delete') {
        return (table: unknown) => {
          for (const ns of namespacesForTable(table)) touched.add(ns)
          return (value as (tbl: unknown) => unknown).call(target, table)
        }
      }
      return (value as (...args: unknown[]) => unknown).bind(target)
    },
  })
}

function createDeferredBuilder(
  factory: (targetDb: DbLike) => unknown,
  invalidateNamespaces?: CacheNamespace[],
) {
  const ops: Array<{ method: string; args: unknown[] }> = []
  const run = async () => {
    const backend = await ensureActiveBackend()
    const target = (backend === 'mongodb' ? mongoDb : mockDb) as unknown as DbLike
    let cur = factory(target) as Record<string, (...args: unknown[]) => unknown>
    for (const op of ops) {
      cur = cur[op.method](...op.args) as Record<string, (...args: unknown[]) => unknown>
    }
    const result = await (cur as unknown as Promise<unknown>)
    if (invalidateNamespaces && invalidateNamespaces.length > 0) {
      await cacheBumpNamespaces(...invalidateNamespaces)
    }
    return result
  }
  const builder: Record<string, unknown> = {
    then(onfulfilled?: (v: unknown) => unknown, onrejected?: (r: unknown) => unknown) {
      return run().then(onfulfilled, onrejected)
    },
  }
  for (const m of ['where', 'orderBy', 'limit', 'for', 'onConflictDoNothing', 'onConflictDoUpdate', 'returning']) {
    builder[m] = (...args: unknown[]) => {
      ops.push({ method: m, args })
      return builder
    }
  }
  return builder
}

const resilientPool = {
  async query(text: string, params: unknown[] = []) {
    return (await ensureActiveBackend()) === 'mongodb'
      ? mongoPool.query(text, params)
      : mockPool.query(text, params)
  },
  async connect() {
    return (await ensureActiveBackend()) === 'mongodb'
      ? mongoPool.connect()
      : mockPool.connect()
  },
  async end() {
    if ((await ensureActiveBackend()) === 'mongodb') {
      return mongoPool.end()
    }
    return mockPool.end()
  },
}

const resilientDb = {
  select(projection?: Record<string, unknown>) {
    return {
      from(table: unknown) {
        return createDeferredBuilder((t) =>
          (t.select as (p?: Record<string, unknown>) => { from: (tbl: unknown) => unknown })(projection).from(table),
        )
      },
    }
  },
  insert(table: unknown) {
    const ns = namespacesForTable(table)
    return {
      values(input: unknown) {
        return createDeferredBuilder(
          (t) => (t.insert as (tbl: unknown) => { values: (v: unknown) => unknown })(table).values(input),
          ns,
        )
      },
    }
  },
  update(table: unknown) {
    const ns = namespacesForTable(table)
    return {
      set(values: Record<string, unknown>) {
        return createDeferredBuilder(
          (t) => (t.update as (tbl: unknown) => { set: (v: Record<string, unknown>) => unknown })(table).set(values),
          ns,
        )
      },
    }
  },
  delete(table: unknown) {
    const ns = namespacesForTable(table)
    return createDeferredBuilder((t) => (t.delete as (tbl: unknown) => unknown)(table), ns)
  },
  async transaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
    const backend = await ensureActiveBackend()
    const touched = new Set<CacheNamespace>()
    const run = (tx: unknown) => fn(trackTransactionNamespaces(tx, touched))
    const result = await (backend === 'mongodb' ? mongoDb.transaction(run) : mockDb.transaction(run))
    if (touched.size > 0) await cacheBumpNamespaces(...touched)
    return result
  },
}

const pool = resilientPool as unknown as Pool
const db = resilientDb as unknown as ReturnType<typeof drizzle>

function getMemoryMediaStore() {
  if (!runtimeGlobal.__mockBlobStore) {
    runtimeGlobal.__mockBlobStore = new Map()
  }
  return runtimeGlobal.__mockBlobStore
}

export function getDatabaseBackend(): 'mongodb' | 'memory' {
  return isMongoConfigured() ? 'mongodb' : 'memory'
}

export async function readPortalFile(id: string, schoolId: string): Promise<StoredPortalFile | null> {
  return (await ensureActiveBackend()) === 'mongodb'
    ? readMongoPortalFile(id, schoolId)
    : readMockPortalFile(id, schoolId)
}

export async function insertPortalFile(input: InsertPortalFileInput): Promise<{ id: string }> {
  return (await ensureActiveBackend()) === 'mongodb'
    ? insertMongoPortalFile(input)
    : insertMockPortalFile(input)
}

export async function readMediaBlob(
  pathname: string,
): Promise<{ data: Uint8Array; contentType: string } | null> {
  if ((await ensureActiveBackend()) === 'mongodb') {
    return readMongoMediaBlob(pathname)
  }
  return readMockMediaBlob(pathname) ?? getMemoryMediaStore().get(pathname) ?? null
}

export async function insertMediaBlob(input: {
  pathname: string
  data: Uint8Array
  contentType: string
  uploadedBy: string
}): Promise<void> {
  if ((await ensureActiveBackend()) === 'mongodb') {
    await insertMongoMediaBlob(input)
    return
  }
  insertMockMediaBlob(input.pathname, input.data, input.contentType)
}

export { pool, db }
