import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalAccounts, portalAssignments, portalSchoolData, portalSchools } from '@/lib/db/schema'
import { cacheRemember } from '@/lib/cache/redis'

const PLATFORM_ID = '__platform__'
const ADMIN_ROLES = ['main_admin', 'sub_admin'] as const

function uniqueSortedKeys(values: string[]): string[] {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).sort()
}

export async function getCachedApprovedSchools() {
  return cacheRemember('schools', 'approved-list', 60, async () => {
    return db
      .select({
        schoolId: portalSchools.schoolId,
        schoolName: portalSchools.schoolName,
        status: portalSchools.status,
      })
      .from(portalSchools)
      .where(eq(portalSchools.status, 'approved'))
  })
}

export async function getCachedSchoolById(schoolId: string) {
  const key = schoolId.trim()
  if (!key) return null
  const result = await cacheRemember('schools', `by-id:${key}`, 60, async () => {
    const [row] = await db
      .select()
      .from(portalSchools)
      .where(eq(portalSchools.schoolId, key))
      .limit(1)
    return row ?? { __missing: true as const }
  })
  return result && '__missing' in result ? null : result
}

export async function getCachedSchoolData(schoolId: string) {
  const key = schoolId.trim()
  if (!key) return null
  const result = await cacheRemember('schoolData', `row:${key}`, 45, async () => {
    const [row] = await db
      .select()
      .from(portalSchoolData)
      .where(eq(portalSchoolData.schoolId, key))
      .limit(1)
    return row ?? { __missing: true as const }
  })
  return result && '__missing' in result ? null : result
}

export async function getCachedSchoolActiveAccounts(schoolId: string) {
  const key = schoolId.trim()
  if (!key) return []
  return cacheRemember('accounts', `school-active:${key}`, 45, async () => {
    return db
      .select()
      .from(portalAccounts)
      .where(and(eq(portalAccounts.schoolId, key), eq(portalAccounts.active, true)))
  })
}

export async function getCachedAllSchools() {
  return cacheRemember('schools', 'all', 45, () => db.select().from(portalSchools))
}

export async function getCachedSchoolsRequestedBy(loginId: string) {
  const key = loginId.trim()
  if (!key) return []
  return cacheRemember('schools', `requested-by:${key}`, 45, () =>
    db.select().from(portalSchools).where(eq(portalSchools.requestedByLogin, key)),
  )
}

export async function getCachedAdminAccounts() {
  return cacheRemember('accounts', 'admins:active', 45, () =>
    db
      .select()
      .from(portalAccounts)
      .where(and(inArray(portalAccounts.role, [...ADMIN_ROLES]), eq(portalAccounts.active, true))),
  )
}

export async function getCachedAccountsByLogins(loginIds: string[]) {
  const keys = uniqueSortedKeys(loginIds)
  if (keys.length === 0) return []
  return cacheRemember('accounts', `by-logins:${keys.join(',')}`, 45, () =>
    db.select().from(portalAccounts).where(inArray(portalAccounts.loginId, keys)),
  )
}

export async function getCachedPlatformRawData() {
  return cacheRemember('schoolData', 'platform:raw', 60, async () => {
    const [row] = await db
      .select()
      .from(portalSchoolData)
      .where(eq(portalSchoolData.schoolId, PLATFORM_ID))
      .limit(1)
    return (row?.data ?? {}) as Record<string, unknown>
  })
}

export async function getCachedSchoolDataRows(schoolIds: string[]) {
  const keys = uniqueSortedKeys(schoolIds)
  if (keys.length === 0) return []
  return cacheRemember('schoolData', `rows:${keys.join(',')}`, 45, () =>
    db.select().from(portalSchoolData).where(inArray(portalSchoolData.schoolId, keys)),
  )
}

export async function getCachedSchoolAssignments(schoolId: string) {
  const key = schoolId.trim()
  if (!key) return []
  return cacheRemember('assignments', `school:${key}`, 30, () =>
    db.select().from(portalAssignments).where(eq(portalAssignments.schoolId, key)),
  )
}

export async function getCachedPlatformBranding() {
  return cacheRemember('branding', 'public', 120, async () => {
    const [row] = await db
      .select()
      .from(portalSchoolData)
      .where(eq(portalSchoolData.schoolId, PLATFORM_ID))
      .limit(1)
    const raw = (row?.data ?? {}) as Record<string, unknown>
    const b = raw.branding && typeof raw.branding === 'object' ? (raw.branding as Record<string, unknown>) : {}
    const companyName = typeof b.companyName === 'string' && b.companyName.trim()
      ? b.companyName.trim().slice(0, 80)
      : 'EduSphere'
    const rawLogo = typeof b.logoUrl === 'string' ? b.logoUrl.trim().slice(0, 300) : ''
    const logoUrl = /^\/api\/portal-files\?id=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawLogo)
      ? rawLogo
      : ''
    return { companyName, logoUrl }
  })
}
