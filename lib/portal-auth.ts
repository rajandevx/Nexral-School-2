import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { and, eq, gt } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalAccounts, portalAuthSessions } from '@/lib/db/schema'
import { cacheGet, cacheSet } from '@/lib/cache/redis'

export const PORTAL_COOKIE = 'edu_portal_session'
export const PORTAL_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

export function hashSessionToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error)
      else resolve(key as Buffer)
    })
  })
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`
}

export async function verifyPassword(password: string, storedHash: string) {
  const parts = storedHash.split('$')
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false
  const salt = Buffer.from(parts[1], 'hex')
  const expected = Buffer.from(parts[2], 'hex')
  if (!salt.length || !expected.length) return false
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, expected.length, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error)
      else resolve(key as Buffer)
    })
  })
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}

interface CachedPortalSession {
  session: typeof portalAuthSessions.$inferSelect
  account: {
    id: string
    loginId: string
    displayName: string
    role: string
    schoolId: string | null
    managerLoginId: string | null
    active: boolean
    mustChangePassword: boolean
  }
}

export async function getPortalSession() {
  const token = (await cookies()).get(PORTAL_COOKIE)?.value
  if (!token) return null

  const tokenHash = hashSessionToken(token)
  const cached = await cacheGet<CachedPortalSession>('sessions', tokenHash)
  if (cached) {
    const exp = cached.session.expiresAt instanceof Date
      ? cached.session.expiresAt
      : new Date(cached.session.expiresAt)
    if (exp > new Date() && cached.account.active) {
      return cached
    }
  }

  const [session] = await db
    .select()
    .from(portalAuthSessions)
    .where(and(
      eq(portalAuthSessions.tokenHash, tokenHash),
      gt(portalAuthSessions.expiresAt, new Date()),
    ))
    .limit(1)

  if (!session) return null

  const [account] = await db
    .select({
      id: portalAccounts.id,
      loginId: portalAccounts.loginId,
      displayName: portalAccounts.displayName,
      role: portalAccounts.role,
      schoolId: portalAccounts.schoolId,
      managerLoginId: portalAccounts.managerLoginId,
      active: portalAccounts.active,
      mustChangePassword: portalAccounts.mustChangePassword,
    })
    .from(portalAccounts)
    .where(and(
      eq(portalAccounts.id, session.accountId),
      eq(portalAccounts.active, true),
    ))
    .limit(1)

  if (!account) return null
  const resolved: CachedPortalSession = { session, account }
  void cacheSet('sessions', tokenHash, resolved, 45)
  return resolved
}
