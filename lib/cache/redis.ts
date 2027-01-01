import Redis from 'ioredis'

export type CacheNamespace =
  | 'schools'
  | 'schoolData'
  | 'accounts'
  | 'sessions'
  | 'assignments'
  | 'branding'

interface L1Entry {
  value: string
  expiresAt: number
}

type CacheGlobal = typeof globalThis & {
  __esRedisClient?: Redis | null
  __esRedisRetryAfter?: number
  __esRedisLogged?: boolean
  __esL1Cache?: Map<string, L1Entry>
  __esNsVersions?: Map<CacheNamespace, number>
  __esNsVerifiedAt?: Map<CacheNamespace, number>
}

const g = globalThis as CacheGlobal
const MAX_L1_ENTRIES = 600
const REDIS_RETRY_COOLDOWN_MS = 15_000
// Namespace versions are re-validated against Redis at most this often. Between
// checks a namespace read is answered from L1 with zero network round-trips.
const NS_VERSION_RECHECK_MS = 4_000
const NS_VERSION_IDLE_RECHECK_MS = 1_000
const KEY_PREFIX = 'edusphere:v1:'

function getL1(): Map<string, L1Entry> {
  if (!g.__esL1Cache) {
    g.__esL1Cache = new Map()
  }
  return g.__esL1Cache
}

function getNsVersions(): Map<CacheNamespace, number> {
  if (!g.__esNsVersions) {
    g.__esNsVersions = new Map()
  }
  return g.__esNsVersions
}

function getNsVerifiedAt(): Map<CacheNamespace, number> {
  if (!g.__esNsVerifiedAt) {
    g.__esNsVerifiedAt = new Map()
  }
  return g.__esNsVerifiedAt
}

function markNamespaceVerified(ns: CacheNamespace, ttlMs: number): void {
  getNsVerifiedAt().set(ns, Date.now() + ttlMs)
}

function l1Get(key: string): string | null {
  const map = getL1()
  const entry = map.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    map.delete(key)
    return null
  }
  // Refresh LRU recency
  map.delete(key)
  map.set(key, entry)
  return entry.value
}

function l1Set(key: string, value: string, ttlSeconds: number): void {
  const map = getL1()
  if (map.size >= MAX_L1_ENTRIES) {
    const now = Date.now()
    for (const [k, entry] of map) {
      if (now > entry.expiresAt || map.size >= MAX_L1_ENTRIES) {
        map.delete(k)
        if (map.size < MAX_L1_ENTRIES - 40) break
      }
    }
  }
  map.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 })
}

function l1DeletePrefix(prefix: string): void {
  const map = getL1()
  for (const k of map.keys()) {
    if (k.startsWith(prefix)) {
      map.delete(k)
    }
  }
}

function normalizeRedisUrl(raw: string): string {
  const cleaned = raw.trim().replace(/^(['"])([\s\S]*)\1$/, '$2').trim()
  if (!/^rediss?:\/\//i.test(cleaned)) return ''
  return cleaned
}

function getRedisClient(): Redis | null {
  const rawUrl = process.env.REDIS_URL?.trim() || ''
  if (!rawUrl) return null
  if (g.__esRedisRetryAfter && Date.now() < g.__esRedisRetryAfter) return null

  if (g.__esRedisClient) {
    const status = g.__esRedisClient.status
    if (status === 'ready' || status === 'connect' || status === 'connecting') {
      return g.__esRedisClient
    }
    if (status === 'end' || status === 'close') {
      g.__esRedisClient = undefined
    }
  }

  const url = normalizeRedisUrl(rawUrl)
  if (!url) return null

  try {
    const useTls = url.toLowerCase().startsWith('rediss://')
    const client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2500,
      commandTimeout: 1500,
      enableOfflineQueue: false,
      retryStrategy: () => null,
      ...(useTls ? { tls: {} } : {}),
    })
    client.on('error', () => {
      g.__esRedisRetryAfter = Date.now() + REDIS_RETRY_COOLDOWN_MS
      if (!g.__esRedisLogged) {
        g.__esRedisLogged = true
        console.info('[EduSphere] Redis unavailable; using fast in-memory cache and retrying automatically.')
      }
    })
    client.on('ready', () => {
      g.__esRedisRetryAfter = undefined
      g.__esRedisLogged = false
    })
    g.__esRedisClient = client
    client.connect().catch(() => {
      g.__esRedisRetryAfter = Date.now() + REDIS_RETRY_COOLDOWN_MS
      g.__esRedisClient = undefined
      client.disconnect()
    })
    return client
  } catch {
    g.__esRedisRetryAfter = Date.now() + REDIS_RETRY_COOLDOWN_MS
    return null
  }
}

function serializeCacheValue(value: unknown): string {
  return JSON.stringify(value, function (key, val) {
    const raw = this && key ? (this as Record<string, unknown>)[key] : val
    if (raw instanceof Date) return { __esDate: raw.toISOString() }
    return val
  })
}

function deserializeCacheValue<T>(raw: string): T {
  return JSON.parse(raw, (_key, val) => {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const rec = val as Record<string, unknown>
      if (typeof rec.__esDate === 'string') return new Date(rec.__esDate)
    }
    return val
  }) as T
}

async function getNamespaceVersion(ns: CacheNamespace): Promise<number> {
  const localVer = getNsVersions().get(ns) ?? 1
  const verifiedUntil = getNsVerifiedAt().get(ns) ?? 0
  if (Date.now() < verifiedUntil) return localVer

  const client = getRedisClient()
  if (client && client.status === 'ready') {
    try {
      const raw = await client.get(`${KEY_PREFIX}ns:${ns}`)
      const remoteVer = raw ? Number(raw) : 1
      if (Number.isFinite(remoteVer) && remoteVer > 0) {
        if (remoteVer !== localVer) {
          getNsVersions().set(ns, remoteVer)
          l1DeletePrefix(`${KEY_PREFIX}${ns}:`)
        }
        markNamespaceVerified(ns, NS_VERSION_RECHECK_MS)
        return remoteVer
      }
    } catch {
      // Fall back to L1 version
    }
  }
  markNamespaceVerified(ns, NS_VERSION_IDLE_RECHECK_MS)
  return localVer
}

export async function cacheGet<T>(ns: CacheNamespace, subKey: string): Promise<T | null> {
  const ver = await getNamespaceVersion(ns)
  const fullKey = `${KEY_PREFIX}${ns}:v${ver}:${subKey}`

  const l1Hit = l1Get(fullKey)
  if (l1Hit !== null) {
    try {
      return deserializeCacheValue<T>(l1Hit)
    } catch {
      getL1().delete(fullKey)
    }
  }

  const client = getRedisClient()
  if (client && client.status === 'ready') {
    try {
      const redisHit = await client.get(fullKey)
      if (redisHit !== null) {
        // Hydrate L1 for 10s to avoid repeated Redis hops on rapid requests
        l1Set(fullKey, redisHit, 10)
        return deserializeCacheValue<T>(redisHit)
      }
    } catch {
      // Ignore transient Redis error; caller will load from DB
    }
  }
  return null
}

export async function cacheSet(
  ns: CacheNamespace,
  subKey: string,
  value: unknown,
  ttlSeconds = 45,
): Promise<void> {
  const ver = await getNamespaceVersion(ns)
  const fullKey = `${KEY_PREFIX}${ns}:v${ver}:${subKey}`
  let serialized: string
  try {
    serialized = serializeCacheValue(value)
  } catch {
    return
  }
  // Keep L1 bounded to modest payloads (< 1.5 MB)
  if (serialized.length <= 1_500_000) {
    l1Set(fullKey, serialized, Math.min(ttlSeconds, 30))
  }
  const client = getRedisClient()
  if (client && client.status === 'ready') {
    try {
      await client.set(fullKey, serialized, 'EX', Math.max(5, Math.round(ttlSeconds)))
    } catch {
      // Ignore transient Redis write failure
    }
  }
}

export async function cacheBumpNamespaces(...namespaces: CacheNamespace[]): Promise<void> {
  const unique = Array.from(new Set(namespaces))
  const versions = getNsVersions()
  for (const ns of unique) {
    const next = (versions.get(ns) ?? 1) + 1
    versions.set(ns, next)
    l1DeletePrefix(`${KEY_PREFIX}${ns}:`)
  }
  const client = getRedisClient()
  if (client && client.status === 'ready') {
    try {
      const pipeline = client.pipeline()
      for (const ns of unique) {
        pipeline.incr(`${KEY_PREFIX}ns:${ns}`)
      }
      const results = await pipeline.exec()
      if (Array.isArray(results)) {
        unique.forEach((ns, idx) => {
          const val = Number(results[idx]?.[1])
          if (Number.isFinite(val) && val > 0) {
            versions.set(ns, val)
          }
        })
      }
      for (const ns of unique) markNamespaceVerified(ns, NS_VERSION_RECHECK_MS)
    } catch {
      // L1 already invalidated immediately
    }
  }
}

export async function cacheRemember<T>(
  ns: CacheNamespace,
  subKey: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  const cached = await cacheGet<T>(ns, subKey)
  if (cached !== null) return cached
  const fresh = await loader()
  if (fresh !== null && fresh !== undefined) {
    void cacheSet(ns, subKey, fresh, ttlSeconds)
  }
  return fresh
}

export function getCacheBackendStatus(): 'redis' | 'memory' {
  const client = g.__esRedisClient
  return client && client.status === 'ready' ? 'redis' : 'memory'
}
