import { randomUUID } from 'node:crypto'
import { getTableColumns, getTableName, type SQL } from 'drizzle-orm'
import { PgDialect } from 'drizzle-orm/pg-core'
import {
  Binary,
  MongoClient,
  type ClientSession,
  type Db,
  type Document,
  type Filter,
} from 'mongodb'
import {
  buildSqlToJsMap,
  createInitialStore,
  createOrderComparator,
  evaluateWhere,
  projectRow,
  type InsertPortalFileInput,
  type Row,
  type StoredPortalFile,
} from './mock-db'

type MongoGlobal = typeof globalThis & {
  __portalMongoClient?: MongoClient
  __portalMongoConnectPromise?: Promise<MongoClient>
  __portalMongoInitPromise?: Promise<Db>
  __portalMongoRetryAfter?: number
  __portalMongoLastLogAt?: number
}

const g = globalThis as MongoGlobal
const dialect = new PgDialect()

const DEFAULT_DB_NAME = 'edusphere'
const INDEXED_FILTER_FIELDS = new Set([
  'id',
  'schoolId',
  'tokenHash',
  'attemptKey',
  'role',
  'active',
  'status',
  'classId',
  'accountId',
  'loginId',
])

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function resolveMongoDbName(uri: string): string {
  const explicit = process.env.MONGODB_DB_NAME?.trim()
  if (explicit) return explicit
  // Support both mongodb+srv:// and multi-host mongodb://h1:27017,h2:27017/dbname?...
  const multiHostMatch = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?#]+)/i.exec(uri)
  if (multiHostMatch && multiHostMatch[1]?.trim()) {
    try {
      return decodeURIComponent(multiHostMatch[1].trim())
    } catch {
      return multiHostMatch[1].trim()
    }
  }
  try {
    const parsed = new URL(uri)
    const pathname = parsed.pathname.replace(/^\/+/, '').trim()
    if (pathname) return decodeURIComponent(pathname)
  } catch {
    // Fallback to default db name if URI uses multi-host format without db path
  }
  return DEFAULT_DB_NAME
}

async function ensureIndexesSafe(
  database: Db,
  collectionName: string,
  specs: Parameters<ReturnType<Db['collection']>['createIndexes']>[0],
): Promise<void> {
  const col = database.collection(collectionName)
  for (const spec of specs) {
    try {
      await col.createIndexes([spec])
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? Number((err as { code?: unknown }).code) : 0
      // Ignore IndexOptionsConflict (85) and IndexKeySpecsConflict (86) on pre-existing Atlas databases
      if (code === 85 || code === 86) continue
      throw err
    }
  }
}

async function ensureCollectionIndexes(database: Db): Promise<void> {
  await Promise.all([
    ensureIndexesSafe(database, 'portal_accounts', [
      { key: { _schoolIdKey: 1, _loginIdLower: 1 }, unique: true, name: 'portal_accounts_school_login_uniq' },
      { key: { id: 1 }, unique: true, name: 'portal_accounts_id_uniq' },
      { key: { schoolId: 1, role: 1 }, name: 'portal_accounts_school_role_idx' },
      { key: { role: 1 }, name: 'portal_accounts_role_idx' },
    ]),
    ensureIndexesSafe(database, 'portal_auth_sessions', [
      { key: { tokenHash: 1 }, unique: true, name: 'portal_auth_sessions_token_uniq' },
      { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: 'portal_auth_sessions_ttl' },
      { key: { accountId: 1 }, name: 'portal_auth_sessions_account_idx' },
    ]),
    ensureIndexesSafe(database, 'portal_schools', [
      { key: { schoolId: 1 }, unique: true, name: 'portal_schools_id_uniq' },
      { key: { status: 1 }, name: 'portal_schools_status_idx' },
      { key: { databaseId: 1 }, name: 'portal_schools_database_idx' },
    ]),
    ensureIndexesSafe(database, 'portal_school_data', [
      { key: { schoolId: 1 }, unique: true, name: 'portal_school_data_school_uniq' },
    ]),
    ensureIndexesSafe(database, 'portal_auth_attempts', [
      { key: { attemptKey: 1 }, unique: true, name: 'portal_auth_attempts_key_uniq' },
    ]),
    ensureIndexesSafe(database, 'portal_assignments', [
      { key: { id: 1 }, unique: true, name: 'portal_assignments_id_uniq' },
      { key: { schoolId: 1, classId: 1 }, name: 'portal_assignments_school_class_idx' },
      { key: { schoolId: 1, createdAt: -1 }, name: 'portal_assignments_school_created_idx' },
    ]),
    ensureIndexesSafe(database, 'portal_files', [
      { key: { id: 1 }, unique: true, name: 'portal_files_id_uniq' },
      { key: { id: 1, schoolId: 1 }, name: 'portal_files_id_school_idx' },
    ]),
    ensureIndexesSafe(database, 'portal_media', [
      { key: { pathname: 1 }, unique: true, name: 'portal_media_pathname_uniq' },
    ]),
    ensureIndexesSafe(database, 'portal_whatsapp_messages', [
      { key: { messageId: 1 }, unique: true, name: 'portal_whatsapp_messages_id_uniq' },
      { key: { from: 1, timestamp: -1 }, name: 'portal_whatsapp_messages_from_idx' },
    ]),
    ensureIndexesSafe(database, 'portal_whatsapp_statuses', [
      { key: { messageId: 1, status: 1 }, unique: true, name: 'portal_whatsapp_statuses_msg_status_uniq' },
    ]),
  ])
}

export function isSafeScalar(value: unknown): value is string | number | boolean | Date | null {
  if (value === null) return true
  if (typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (value instanceof Date) return !Number.isNaN(value.getTime())
  return false
}

export function sanitizeForMongo<T>(value: T): T {
  if (value === null || value === undefined) return value
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    value instanceof Date ||
    value instanceof Binary ||
    Buffer.isBuffer(value) ||
    value instanceof Uint8Array
  ) {
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForMongo(item)) as unknown as T
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(key)) continue
      if (key.startsWith('$')) continue
      out[key] = sanitizeForMongo(val)
    }
    return out as T
  }
  return value
}

function stripInternalFields(doc: Document): Row {
  const out: Row = {}
  for (const [k, v] of Object.entries(doc)) {
    if (k === '_id' || k === '_schoolIdKey' || k === '_loginIdLower') continue
    out[k] = v
  }
  return out
}

function withAccountKeys(record: Row): Row {
  return {
    ...record,
    _schoolIdKey: String(record.schoolId ?? ''),
    _loginIdLower: String(record.loginId ?? '').toLowerCase(),
  }
}

/**
 * Extracts a safe coarse MongoDB equality filter from a compiled Drizzle SQL WHERE clause.
 * Only allows strictly validated scalar literals on known fields and only when the clause
 * has no top-level OR disjunction (so we never under-fetch matching documents).
 * Exact predicate semantics are always verified afterwards via evaluateWhere().
 */
export function extractSafeMongoFilter(whereSql: SQL | undefined, table: unknown): Filter<Document> {
  if (!whereSql) return {}
  const { sql: rawSql, params } = dialect.sqlToQuery(whereSql)
  if (!rawSql.trim()) return {}
  // Never push down partial filters if OR or NOT could widen matches beyond a single equality
  if (/\b(?:or|not)\b/i.test(rawSql)) return {}

  const tableName = getTableName(table as never)
  const colMap = buildSqlToJsMap(table)
  const filter: Filter<Document> = {}

  // Match simple equality clauses: ("table".)"col" = $1
  const eqRegex = /(?:^|[\s(])(?:"[^"]+"\.)?"([a-zA-Z0-9_]+)"\s*=\s*\$(\d+)/g
  let match: RegExpExecArray | null
  while ((match = eqRegex.exec(rawSql)) !== null) {
    const colName = match[1]
    const paramIndex = Number(match[2]) - 1
    const jsKey = colMap[colName] ?? colName
    if (!INDEXED_FILTER_FIELDS.has(jsKey)) continue
    const val = params[paramIndex]
    if (!isSafeScalar(val)) continue
    if (val !== null) {
      filter[jsKey] = val
    }
  }

  // Match case-insensitive loginId equality on portal_accounts: lower("login_id") = $n or lower($n)
  if (tableName === 'portal_accounts') {
    const lowerLoginRegex = /lower\((?:"[^"]+"\.)?"login_id"\)\s*=\s*(?:lower\()?\$(\d+)\)?/i
    const m = lowerLoginRegex.exec(rawSql)
    if (m) {
      const val = params[Number(m[1]) - 1]
      if (typeof val === 'string') {
        filter._loginIdLower = val.toLowerCase()
      }
    }
  }

  return filter
}

// True when the WHERE clause is a single equality that the coarse filter fully covers,
// so an update can run directly without reading the document back.
function isExactSingleEqualityFilter(whereSql: SQL, coarseFilter: Filter<Document>): boolean {
  if (Object.keys(coarseFilter).length !== 1) return false
  const { sql: rawSql } = dialect.sqlToQuery(whereSql)
  const normalized = rawSql.trim().replace(/^\((.*)\)$/, '$1').trim()
  return /^(?:"[^"]+"\.)?"[a-zA-Z0-9_]+"\s*=\s*\$\d+$/.test(normalized)
}

function getUniqueConflictFilter(tableName: string, record: Row): Filter<Document> | null {
  if (tableName === 'portal_accounts') {
    return {
      _schoolIdKey: String(record.schoolId ?? ''),
      _loginIdLower: String(record.loginId ?? '').toLowerCase(),
    }
  }
  if (tableName === 'portal_schools' || tableName === 'portal_school_data') {
    if (!isSafeScalar(record.schoolId)) return null
    return { schoolId: record.schoolId }
  }
  if (tableName === 'portal_auth_sessions') {
    if (!isSafeScalar(record.tokenHash)) return null
    return { tokenHash: record.tokenHash }
  }
  if (tableName === 'portal_auth_attempts') {
    if (!isSafeScalar(record.attemptKey)) return null
    return { attemptKey: record.attemptKey }
  }
  if (tableName === 'portal_assignments' || tableName === 'portal_files') {
    if (!isSafeScalar(record.id)) return null
    return { id: record.id }
  }
  return null
}

function mapMongoDuplicateError(err: unknown): never {
  if (
    err &&
    typeof err === 'object' &&
    'code' in err &&
    Number((err as { code?: unknown }).code) === 11000
  ) {
    const dup = new Error('duplicate key value violates unique constraint') as Error & { code?: string }
    dup.code = '23505'
    throw dup
  }
  throw err
}

function isStandaloneTxError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { code?: unknown; codeName?: unknown; message?: unknown }
  if (Number(e.code) === 20 || e.codeName === 'IllegalOperation') return true
  const msg = String(e.message ?? '')
  return /replica set|transaction numbers are only allowed/i.test(msg)
}

const MONGO_RETRY_COOLDOWN_MS = 15_000

function describeMongoError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err)
  const redacted = raw.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[uri]').replace(/\s+/g, ' ').trim()
  return redacted.slice(0, 180) || 'unknown error'
}

export function normalizeMongoUri(raw: string): string {
  const unquoted = raw.trim().replace(/^(['"])([\s\S]*)\1$/, '$2').trim()
  if (!unquoted) return ''
  const atIdx = unquoted.lastIndexOf('@')
  const normalized =
    atIdx !== -1
      ? unquoted.slice(0, atIdx + 1).replace(/[\r\n]+/g, '') +
        unquoted.slice(atIdx + 1).replace(/\s+/g, '')
      : unquoted.replace(/\s+/g, '')
  if (!/^mongodb(?:\+srv)?:\/\//i.test(normalized)) {
    throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv://')
  }
  return normalized
}

export async function getMongoClient(): Promise<MongoClient> {
  const rawUri = process.env.MONGODB_URI?.trim() || ''
  if (!rawUri) {
    throw new Error('MONGODB_URI environment variable is not configured.')
  }
  const uri = normalizeMongoUri(rawUri)
  if (g.__portalMongoClient) return g.__portalMongoClient
  if (g.__portalMongoRetryAfter && Date.now() < g.__portalMongoRetryAfter) {
    throw new Error('MongoDB Atlas connection is cooling down before retry.')
  }
  if (!g.__portalMongoConnectPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      retryReads: true,
      family: 4,
    })
    g.__portalMongoConnectPromise = client
      .connect()
      .then((connected) => {
        g.__portalMongoClient = connected
        g.__portalMongoRetryAfter = undefined
        return connected
      })
      .catch(async (err) => {
        g.__portalMongoConnectPromise = undefined
        g.__portalMongoClient = undefined
        g.__portalMongoInitPromise = undefined
        g.__portalMongoRetryAfter = Date.now() + MONGO_RETRY_COOLDOWN_MS
        await client.close().catch(() => {})
        const now = Date.now()
        if (!g.__portalMongoLastLogAt || now - g.__portalMongoLastLogAt > 60_000) {
          g.__portalMongoLastLogAt = now
          const msg = err instanceof Error ? err.message : String(err)
          if (/tlsv1 alert internal error|SSL alert number 80/i.test(msg)) {
            console.error(
              '[EduSphere] MongoDB Atlas rejected the TLS handshake (allow Vercel access in Atlas Network Access). Retrying automatically.',
            )
          } else {
            console.error(
              `[EduSphere] MongoDB connection failed (${describeMongoError(err)}). Retrying automatically.`,
            )
          }
        }
        throw err
      })
  }
  return g.__portalMongoConnectPromise
}

export async function getMongoDb(): Promise<Db> {
  if (g.__portalMongoInitPromise) return g.__portalMongoInitPromise

  const rawUri = process.env.MONGODB_URI?.trim()
  if (!rawUri) {
    throw new Error('MONGODB_URI environment variable is not configured.')
  }
  const uri = normalizeMongoUri(rawUri)
  const dbName = resolveMongoDbName(uri)

  g.__portalMongoInitPromise = (async () => {
    const client = await getMongoClient()
    const database = client.db(dbName)

    // Ensure indexes across all EduSphere collections (idempotent and conflict-safe for existing databases)
    await ensureCollectionIndexes(database)

    // Strict non-destructive bootstrap:
    // Never delete, reset, or re-seed if portal_meta already records initialization
    // OR if ANY existing data is already present in MongoDB from prior deployments.
    const metaCol = database.collection<{ _id: string; initializedAt: Date; preservedExisting: boolean }>('portal_meta')
    const [bootstrapMeta, acctCount, schoolCount, schoolDataCount, assignmentCount] = await Promise.all([
      metaCol.findOne({ _id: 'bootstrap_v1' }),
      database.collection('portal_accounts').countDocuments({}, { limit: 1 }),
      database.collection('portal_schools').countDocuments({}, { limit: 1 }),
      database.collection('portal_school_data').countDocuments({}, { limit: 1 }),
      database.collection('portal_assignments').countDocuments({}, { limit: 1 }),
    ])

    const hasExistingData = acctCount > 0 || schoolCount > 0 || schoolDataCount > 0 || assignmentCount > 0

    if (!bootstrapMeta && !hasExistingData) {
      const seed = createInitialStore()

      const accountOps = (seed.tables.portal_accounts ?? []).map((raw) => {
        const doc = sanitizeForMongo(withAccountKeys(raw))
        return {
          updateOne: {
            filter: {
              _schoolIdKey: doc._schoolIdKey,
              _loginIdLower: doc._loginIdLower,
            },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        }
      })
      if (accountOps.length > 0) {
        await database.collection('portal_accounts').bulkWrite(accountOps, { ordered: false })
      }

      const schoolOps = (seed.tables.portal_schools ?? []).map((raw) => {
        const doc = sanitizeForMongo(raw)
        return {
          updateOne: {
            filter: { schoolId: doc.schoolId },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        }
      })
      if (schoolOps.length > 0) {
        await database.collection('portal_schools').bulkWrite(schoolOps, { ordered: false })
      }

      const schoolDataOps = (seed.tables.portal_school_data ?? []).map((raw) => {
        const doc = sanitizeForMongo(raw)
        return {
          updateOne: {
            filter: { schoolId: doc.schoolId },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        }
      })
      if (schoolDataOps.length > 0) {
        await database.collection('portal_school_data').bulkWrite(schoolDataOps, { ordered: false })
      }

      const assignmentOps = (seed.tables.portal_assignments ?? []).map((raw) => {
        const doc = sanitizeForMongo(raw)
        return {
          updateOne: {
            filter: { id: doc.id },
            update: { $setOnInsert: doc },
            upsert: true,
          },
        }
      })
      if (assignmentOps.length > 0) {
        await database.collection('portal_assignments').bulkWrite(assignmentOps, { ordered: false })
      }

      await metaCol.updateOne(
        { _id: 'bootstrap_v1' },
        { $setOnInsert: { _id: 'bootstrap_v1', initializedAt: new Date(), preservedExisting: false } },
        { upsert: true },
      )
      console.info('[EduSphere] MongoDB was empty; initialized it with starter data.')
    } else if (!bootstrapMeta && hasExistingData) {
      await metaCol.updateOne(
        { _id: 'bootstrap_v1' },
        { $setOnInsert: { _id: 'bootstrap_v1', initializedAt: new Date(), preservedExisting: true } },
        { upsert: true },
      )
    }

    return database
  })().catch((err) => {
    g.__portalMongoInitPromise = undefined
    throw err
  })

  return g.__portalMongoInitPromise
}

export async function ensureMongoReady(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim()
  if (!uri) return false
  if (g.__portalMongoRetryAfter && Date.now() < g.__portalMongoRetryAfter) return false
  try {
    await getMongoDb()
    return true
  } catch {
    g.__portalMongoInitPromise = undefined
    g.__portalMongoRetryAfter = Date.now() + MONGO_RETRY_COOLDOWN_MS
    return false
  }
}

export function getConfiguredMongoDbName(): string {
  const rawUri = process.env.MONGODB_URI?.trim()
  if (!rawUri) return process.env.MONGODB_DB_NAME?.trim() || 'edusphere'
  try {
    return resolveMongoDbName(normalizeMongoUri(rawUri))
  } catch {
    return process.env.MONGODB_DB_NAME?.trim() || 'edusphere'
  }
}

/**
 * Creates (or re-opens) an additional EduSphere database on the configured cluster.
 * Non-destructive: only adds indexes and a registry marker, never drops collections.
 */
export async function initializeMongoDatabase(
  dbName: string,
  createdBy: string,
): Promise<{ dbName: string }> {
  if (!/^[a-z0-9][a-z0-9_-]{1,47}$/.test(dbName)) {
    throw new Error('Invalid MongoDB database name.')
  }
  const client = await getMongoClient()
  const database = client.db(dbName)
  await ensureCollectionIndexes(database)
  const meta = database.collection<{ _id: string }>('portal_meta')
  await meta.updateOne(
    { _id: 'database_registry' },
    {
      $setOnInsert: {
        _id: 'database_registry',
        initializedAt: new Date(),
        createdBy: createdBy.slice(0, 120),
        source: 'admin-utility',
      },
    },
    { upsert: true },
  )
  return { dbName }
}

function createMongoQueryApi(session?: ClientSession) {
  const sessionOpts = session ? { session } : {}

  const base = {
    select(projection?: Record<string, unknown>) {
      return {
        from(table: unknown) {
          let whereExpr: SQL | undefined
          let orderExprs: unknown[] = []
          let limitCount: number | undefined

          const exec = async (): Promise<Row[]> => {
            const database = await getMongoDb()
            const tableName = getTableName(table as never)
            const coarseFilter = extractSafeMongoFilter(whereExpr, table)
            const rawDocs = await database
              .collection(tableName)
              .find(coarseFilter, sessionOpts)
              .toArray()

            let rows = rawDocs
              .map(stripInternalFields)
              .filter((row) => evaluateWhere(whereExpr, table, row))

            if (orderExprs.length > 0) {
              rows = [...rows].sort(createOrderComparator(orderExprs, table))
            }
            if (typeof limitCount === 'number') {
              rows = rows.slice(0, limitCount)
            }
            return rows.map((row) => projectRow(row, projection))
          }

          const builder = {
            where(cond: SQL) {
              whereExpr = cond
              return builder
            },
            orderBy(...exprs: unknown[]) {
              orderExprs = exprs
              return builder
            },
            limit(n: number) {
              limitCount = n
              return builder
            },
            for() {
              return builder
            },
            then<TResult1 = Row[], TResult2 = never>(
              onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
              onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
            ) {
              return exec().then(onfulfilled, onrejected)
            },
          }
          return builder
        },
      }
    },

    insert(table: unknown) {
      return {
        values(input: Row | Row[]) {
          const items = Array.isArray(input) ? input : [input]
          let conflictMode: 'none' | 'ignore' | 'update' = 'none'
          let conflictUpdateSet: Record<string, unknown> | undefined
          let returningProj: Record<string, unknown> | undefined | null = null

          const exec = async (): Promise<Row[]> => {
            const database = await getMongoDb()
            const tableName = getTableName(table as never)
            const collection = database.collection(tableName)
            const tableCols = getTableColumns(table as never)
            const now = new Date()
            const affected: Row[] = []

            for (const raw of items) {
              const record: Row = { ...raw }
              if (
                (tableName === 'portal_accounts' ||
                  tableName === 'portal_assignments' ||
                  tableName === 'portal_files') &&
                !record.id
              ) {
                record.id = randomUUID()
              }
              if ('createdAt' in tableCols && !record.createdAt) {
                record.createdAt = now
              }
              if ('updatedAt' in tableCols && !record.updatedAt) {
                record.updatedAt = now
              }
              if (tableName === 'portal_assignments' && record.description === undefined) {
                record.description = ''
              }

              const docToStore = sanitizeForMongo(
                tableName === 'portal_accounts' ? withAccountKeys(record) : record,
              )
              const conflictFilter = getUniqueConflictFilter(tableName, record)

              if (conflictMode === 'none') {
                try {
                  await collection.insertOne(docToStore, sessionOpts)
                } catch (err) {
                  mapMongoDuplicateError(err)
                }
                affected.push(stripInternalFields(docToStore))
                continue
              }

              if (conflictMode === 'ignore') {
                if (conflictFilter) {
                  const res = await collection.updateOne(
                    conflictFilter,
                    { $setOnInsert: docToStore },
                    { upsert: true, ...sessionOpts },
                  )
                  if (res.upsertedCount > 0) {
                    affected.push(stripInternalFields(docToStore))
                  }
                } else {
                  try {
                    await collection.insertOne(docToStore, sessionOpts)
                    affected.push(stripInternalFields(docToStore))
                  } catch (err) {
                    if (
                      !(
                        err &&
                        typeof err === 'object' &&
                        'code' in err &&
                        Number((err as { code?: unknown }).code) === 11000
                      )
                    ) {
                      throw err
                    }
                  }
                }
                continue
              }

              // conflictMode === 'update'
              if (conflictFilter) {
                if (tableName === 'portal_school_data') {
                  const incomingData = sanitizeForMongo(
                    (record.data && typeof record.data === 'object' ? record.data : {}) as Row,
                  )
                  await collection.updateOne(
                    conflictFilter,
                    [{ $set: { data: { $mergeObjects: [{ $ifNull: ['$data', {}] }, incomingData] }, updatedAt: now } }],
                    { upsert: true, ...sessionOpts },
                  )
                  affected.push({ ...record, data: incomingData, updatedAt: now })
                  continue
                }
                const existingRaw = await collection.findOne(conflictFilter, sessionOpts)
                if (existingRaw) {
                  const existing = stripInternalFields(existingRaw)
                  if (tableName === 'portal_school_data') {
                    const existingData = (
                      existing.data && typeof existing.data === 'object' ? existing.data : {}
                    ) as Row
                    const incomingData = (
                      record.data && typeof record.data === 'object' ? record.data : {}
                    ) as Row
                    const merged = sanitizeForMongo({ ...existingData, ...incomingData })
                    await collection.updateOne(
                      { _id: existingRaw._id },
                      { $set: { data: merged, updatedAt: now } },
                      sessionOpts,
                    )
                    affected.push({ ...existing, data: merged, updatedAt: now })
                  } else if (tableName === 'portal_auth_attempts') {
                    const windowMs = 15 * 60 * 1000
                    const started =
                      existing.windowStartedAt instanceof Date
                        ? existing.windowStartedAt.getTime()
                        : 0
                    const expired = started < now.getTime() - windowMs
                    const nextAttempts = expired ? 1 : Number(existing.attempts ?? 0) + 1
                    const nextWindowStart = expired ? now : existing.windowStartedAt
                    const nextLockedUntil =
                      nextAttempts >= 8 ? new Date(now.getTime() + windowMs) : existing.lockedUntil ?? null
                    const patch = {
                      attempts: nextAttempts,
                      windowStartedAt: nextWindowStart,
                      lockedUntil: nextLockedUntil,
                    }
                    await collection.updateOne({ _id: existingRaw._id }, { $set: patch }, sessionOpts)
                    affected.push({ ...existing, ...patch })
                  } else if (conflictUpdateSet) {
                    const patch: Row = {}
                    for (const [k, v] of Object.entries(conflictUpdateSet)) {
                      if (v !== undefined && typeof (v as { queryChunks?: unknown }).queryChunks === 'undefined') {
                        patch[k] = v
                      }
                    }
                    const nextDoc = { ...existing, ...patch }
                    const storedPatch = sanitizeForMongo(
                      tableName === 'portal_accounts' ? withAccountKeys(nextDoc) : patch,
                    )
                    await collection.updateOne(
                      { _id: existingRaw._id },
                      { $set: storedPatch },
                      sessionOpts,
                    )
                    affected.push(nextDoc)
                  } else {
                    affected.push(existing)
                  }
                  continue
                }
              }

              try {
                await collection.insertOne(docToStore, sessionOpts)
              } catch (err) {
                mapMongoDuplicateError(err)
              }
              affected.push(stripInternalFields(docToStore))
            }

            if (returningProj === null) return []
            return affected.map((r) => projectRow(r, returningProj ?? undefined))
          }

          const builder = {
            onConflictDoNothing() {
              conflictMode = 'ignore'
              return builder
            },
            onConflictDoUpdate(opts: { target: unknown; set: Record<string, unknown> }) {
              conflictMode = 'update'
              conflictUpdateSet = opts.set
              return builder
            },
            returning(projection?: Record<string, unknown>) {
              returningProj = projection
              return builder
            },
            then<TResult1 = Row[], TResult2 = never>(
              onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
              onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
            ) {
              return exec().then(onfulfilled, onrejected)
            },
          }
          return builder
        },
      }
    },

    update(table: unknown) {
      return {
        set(values: Record<string, unknown>) {
          let whereExpr: SQL | undefined
          let returningProj: Record<string, unknown> | undefined | null = null

          const exec = async (): Promise<Row[]> => {
            const database = await getMongoDb()
            const tableName = getTableName(table as never)
            const collection = database.collection(tableName)
            const coarseFilter = extractSafeMongoFilter(whereExpr, table)

            if (
              returningProj === null &&
              tableName !== 'portal_accounts' &&
              whereExpr &&
              isExactSingleEqualityFilter(whereExpr, coarseFilter)
            ) {
              const patch: Row = {}
              for (const [k, v] of Object.entries(values)) {
                if (v !== undefined) patch[k] = v
              }
              try {
                await collection.updateOne(coarseFilter, { $set: sanitizeForMongo(patch) }, sessionOpts)
              } catch (err) {
                mapMongoDuplicateError(err)
              }
              return []
            }

            const rawDocs = await collection.find(coarseFilter, sessionOpts).toArray()

            const matched: Row[] = []
            for (const rawDoc of rawDocs) {
              const cleanDoc = stripInternalFields(rawDoc)
              if (!evaluateWhere(whereExpr, table, cleanDoc)) continue

              const patch: Row = {}
              for (const [k, v] of Object.entries(values)) {
                if (v !== undefined) patch[k] = v
              }
              const updated = { ...cleanDoc, ...patch }
              const mongoPatch = sanitizeForMongo(
                tableName === 'portal_accounts'
                  ? {
                      ...patch,
                      _schoolIdKey: String(updated.schoolId ?? ''),
                      _loginIdLower: String(updated.loginId ?? '').toLowerCase(),
                    }
                  : patch,
              )

              try {
                await collection.updateOne(
                  { _id: rawDoc._id },
                  { $set: mongoPatch },
                  sessionOpts,
                )
              } catch (err) {
                mapMongoDuplicateError(err)
              }
              matched.push(updated)
            }

            if (returningProj === null) return []
            return matched.map((r) => projectRow(r, returningProj ?? undefined))
          }

          const builder = {
            where(cond: SQL) {
              whereExpr = cond
              return builder
            },
            returning(projection?: Record<string, unknown>) {
              returningProj = projection
              return builder
            },
            then<TResult1 = Row[], TResult2 = never>(
              onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
              onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
            ) {
              return exec().then(onfulfilled, onrejected)
            },
          }
          return builder
        },
      }
    },

    delete(table: unknown) {
      let whereExpr: SQL | undefined
      let returningProj: Record<string, unknown> | undefined | null = null

      const exec = async (): Promise<Row[]> => {
        const database = await getMongoDb()
        const tableName = getTableName(table as never)
        const collection = database.collection(tableName)
        const coarseFilter = extractSafeMongoFilter(whereExpr, table)
        const rawDocs = await collection.find(coarseFilter, sessionOpts).toArray()

        const idsToDelete: Array<typeof rawDocs[number]['_id']> = []
        const removed: Row[] = []
        for (const rawDoc of rawDocs) {
          const cleanDoc = stripInternalFields(rawDoc)
          if (evaluateWhere(whereExpr, table, cleanDoc)) {
            idsToDelete.push(rawDoc._id)
            removed.push(cleanDoc)
          }
        }
        if (idsToDelete.length > 0) {
          await collection.deleteMany({ _id: { $in: idsToDelete } }, sessionOpts)
        }
        if (returningProj === null) return []
        return removed.map((r) => projectRow(r, returningProj ?? undefined))
      }

      const builder = {
        where(cond: SQL) {
          whereExpr = cond
          return builder
        },
        returning(projection?: Record<string, unknown>) {
          returningProj = projection
          return builder
        },
        then<TResult1 = Row[], TResult2 = never>(
          onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
          onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
        ) {
          return exec().then(onfulfilled, onrejected)
        },
      }
      return builder
    },
  }

  return base
}

export function createMongoDb() {
  const rootApi = createMongoQueryApi()
  return {
    ...rootApi,
    async transaction<T>(fn: (tx: ReturnType<typeof createMongoQueryApi>) => Promise<T>): Promise<T> {
      await getMongoDb()
      const client = await getMongoClient()
      const session = client.startSession()
      try {
        let result!: T
        await session.withTransaction(async () => {
          result = await fn(createMongoQueryApi(session))
        })
        return result
      } catch (err) {
        if (isStandaloneTxError(err)) {
          return await fn(createMongoQueryApi())
        }
        throw err
      } finally {
        await session.endSession()
      }
    },
  }
}

export async function readMongoPortalFile(id: string, schoolId: string): Promise<StoredPortalFile | null> {
  if (typeof id !== 'string' || typeof schoolId !== 'string') return null
  const database = await getMongoDb()
  const doc = await database.collection('portal_files').findOne({ id, schoolId })
  if (!doc) return null

  const raw = doc.data
  let buf: Buffer
  if (raw instanceof Binary) {
    buf = Buffer.from(raw.buffer)
  } else if (Buffer.isBuffer(raw)) {
    buf = raw
  } else if (raw instanceof Uint8Array) {
    buf = Buffer.from(raw)
  } else if (raw && typeof raw === 'object' && 'buffer' in raw) {
    buf = Buffer.from((raw as { buffer: Uint8Array }).buffer)
  } else {
    buf = Buffer.alloc(0)
  }

  return {
    name: String(doc.name ?? 'file'),
    contentType: String(doc.contentType ?? 'application/octet-stream'),
    data: buf,
  }
}

export async function insertMongoPortalFile(input: InsertPortalFileInput): Promise<{ id: string }> {
  const database = await getMongoDb()
  const id = randomUUID()
  await database.collection('portal_files').insertOne({
    id,
    schoolId: String(input.schoolId),
    name: String(input.name),
    contentType: String(input.contentType),
    size: Number(input.size),
    data: new Binary(input.data),
    uploadedBy: String(input.uploadedBy),
    createdAt: new Date(),
  })
  return { id }
}

export async function readMongoMediaBlob(
  pathname: string,
): Promise<{ data: Uint8Array; contentType: string } | null> {
  if (typeof pathname !== 'string' || !pathname.startsWith('school-media/')) return null
  const database = await getMongoDb()
  const doc = await database.collection('portal_media').findOne({ pathname })
  if (!doc) return null

  const raw = doc.data
  let buf: Uint8Array
  if (raw instanceof Binary) {
    buf = new Uint8Array(raw.buffer)
  } else if (Buffer.isBuffer(raw)) {
    buf = new Uint8Array(raw)
  } else if (raw instanceof Uint8Array) {
    buf = raw
  } else if (raw && typeof raw === 'object' && 'buffer' in raw) {
    buf = new Uint8Array((raw as { buffer: Uint8Array }).buffer)
  } else {
    return null
  }

  return {
    data: buf,
    contentType: String(doc.contentType ?? 'application/octet-stream'),
  }
}

export async function insertMongoMediaBlob(input: {
  pathname: string
  data: Uint8Array
  contentType: string
  uploadedBy: string
}): Promise<void> {
  const database = await getMongoDb()
  await database.collection('portal_media').updateOne(
    { pathname: String(input.pathname) },
    {
      $setOnInsert: {
        pathname: String(input.pathname),
        contentType: String(input.contentType),
        size: input.data.byteLength,
        data: new Binary(Buffer.from(input.data)),
        uploadedBy: String(input.uploadedBy),
        createdAt: new Date(),
      },
    },
    { upsert: true },
  )
}

export const mongoPool = {
  async query(text: string, params: unknown[] = []) {
    if (/SELECT\s+name,\s*content_type,\s*data\s+FROM\s+portal_files/i.test(text)) {
      const [id, schoolId] = params
      const found = await readMongoPortalFile(String(id ?? ''), String(schoolId ?? ''))
      return {
        rows: found
          ? [{ name: found.name, content_type: found.contentType, data: found.data }]
          : [],
      }
    }
    if (/INSERT\s+INTO\s+portal_files/i.test(text)) {
      const [schoolId, name, contentType, size, data, uploadedBy] = params
      const { id } = await insertMongoPortalFile({
        schoolId: String(schoolId ?? ''),
        name: String(name ?? 'file'),
        contentType: String(contentType ?? 'application/octet-stream'),
        size: Number(size ?? 0),
        data: Buffer.isBuffer(data) ? data : Buffer.from(data as Uint8Array),
        uploadedBy: String(uploadedBy ?? ''),
      })
      return { rows: [{ id }] }
    }
    return { rows: [] }
  },
  async connect() {
    await getMongoDb()
    return {
      query: mongoPool.query,
      release: () => {},
    }
  },
  async end() {
    if (g.__portalMongoClient) {
      await g.__portalMongoClient.close()
      g.__portalMongoClient = undefined
      g.__portalMongoConnectPromise = undefined
      g.__portalMongoInitPromise = undefined
    }
  },
}

export const mongoDb = createMongoDb()
