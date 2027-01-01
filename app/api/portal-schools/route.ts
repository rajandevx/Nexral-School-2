import { guard } from '@/lib/api-guard'
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalAccounts, portalAuthSessions, portalSchoolData, portalSchools } from '@/lib/db/schema'
import { getPortalSession, hashPassword } from '@/lib/portal-auth'
import { DEFAULT_DATABASE_ID, normalizePlatformDatabases } from '@/lib/platform-databases'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const emptySchoolData = { classes: [], teachers: [], students: [], notices: [] }

async function resolveAssignableDatabaseId(raw: unknown): Promise<string | null> {
  const candidate = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  const databaseId = candidate || DEFAULT_DATABASE_ID
  if (databaseId === DEFAULT_DATABASE_ID) return databaseId
  if (!/^[a-z0-9][a-z0-9_-]{1,47}$/.test(databaseId)) return null
  const [row] = await db
    .select()
    .from(portalSchoolData)
    .where(eq(portalSchoolData.schoolId, '__platform__'))
    .limit(1)
  const data = (row?.data ?? {}) as Record<string, unknown>
  const databases = normalizePlatformDatabases(data.databases)
  return databases.some((d) => d.id === databaseId) ? databaseId : null
}

async function handlePOST(request: Request) {
  const current = await getPortalSession()
  if (!current) return NextResponse.json({ error: 'Sign in to manage schools.' }, { status: 401 })
  if (!['main_admin', 'sub_admin'].includes(current.account.role)) {
    return NextResponse.json({ error: 'Your role is not allowed to register a school.' }, { status: 403 })
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const schoolId = typeof body.schoolId === 'string' ? body.schoolId.trim().toLowerCase() : ''
  const schoolName = typeof body.schoolName === 'string' ? body.schoolName.trim().slice(0, 180) : ''
  const principalName = typeof body.principalName === 'string' ? body.principalName.trim().slice(0, 160) : ''
  const principalLoginId = typeof body.principalLoginId === 'string' ? body.principalLoginId.trim().slice(0, 120) : ''
  const principalPassword = body.principalPassword
  const address = typeof body.address === 'string' ? body.address.trim().slice(0, 500) : ''
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : ''
  const phone = rawPhone.replace(/\D/g, '')
  const email = typeof body.email === 'string' ? body.email.trim().slice(0, 254).toLowerCase() : ''

  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(schoolId) || schoolId === 'admn' || !schoolName || !principalName || !principalLoginId ||
      typeof principalPassword !== 'string' || principalPassword.length < 4 || principalPassword.length > 256 ||
      (rawPhone && (/[a-zA-Z]/.test(rawPhone) || phone.length < 7 || phone.length > 15)) ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) {
    return NextResponse.json({ error: 'Check the school details, numeric phone number, valid email, and password (4+ chars).' }, { status: 400 })
  }

  const databaseId = await resolveAssignableDatabaseId(body.databaseId)
  if (!databaseId) {
    return NextResponse.json({ error: 'Choose a valid database to assign this school.' }, { status: 400 })
  }

  const status = current.account.role === 'sub_admin' ? 'pending' : 'approved'
  const school = {
    schoolId,
    schoolName,
    address,
    phone,
    email,
    principalName,
    principalLoginId,
    status,
    databaseId,
    requestedByLogin: current.account.loginId,
    requestedByRole: current.account.role,
    approvedByLogin: status === 'approved' ? current.account.loginId : null,
  }

  try {
    await db.transaction(async (tx) => {
      await tx.insert(portalSchools).values(school)
      await tx.insert(portalAccounts).values({
        id: randomUUID(),
        loginId: principalLoginId,
        displayName: principalName,
        role: 'principal',
        schoolId,
        managerLoginId: null,
        createdByLogin: current.account.loginId,
        passwordHash: await hashPassword(principalPassword),
        active: status === 'approved',
        mustChangePassword: false,
      })
      await tx.insert(portalSchoolData).values({
        schoolId,
        data: {
          ...emptySchoolData,
          extras: {
            secureFolder: {
              userPasswords: {
                [principalLoginId.toLowerCase()]: principalPassword,
              },
            },
          },
        },
      })
    })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'That school ID or principal login is already in use.' }, { status: 409 })
    }
    throw error
  }

  return NextResponse.json({ created: true, status }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
}

async function handlePATCH(request: Request) {
  const current = await getPortalSession()
  if (!current) return NextResponse.json({ error: 'Sign in to manage schools.' }, { status: 401 })
  if (!['main_admin', 'principal'].includes(current.account.role)) {
    return NextResponse.json({ error: 'Your role is not allowed to manage school setup.' }, { status: 403 })
  }
  if (current.account.mustChangePassword) return NextResponse.json({ error: 'Change your initial password before editing school setup.' }, { status: 401 })

  let body: { schoolId?: string; action?: string; schoolName?: string; address?: string; phone?: string; email?: string; databaseId?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  const schoolId = body.schoolId?.trim().toLowerCase()
  if (current.account.role === 'principal') {
    const profileSchoolId = current.account.schoolId
    const schoolName = body.schoolName?.trim().slice(0, 180) ?? ''
    const address = body.address?.trim().slice(0, 500) ?? ''
    const rawPhone = body.phone?.trim().slice(0, 40) ?? ''
    const phone = rawPhone.replace(/\D/g, '')
    const email = body.email?.trim().slice(0, 254).toLowerCase() ?? ''
    if (body.action !== 'update-profile' || !profileSchoolId || schoolId !== profileSchoolId || schoolName.length < 2 || address.length < 5 || /[a-zA-Z]/.test(rawPhone) || phone.length < 7 || phone.length > 15 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ error: 'Enter a school name, complete address, numeric phone (7–15 digits) and valid email.' }, { status: 400 })
    }
    const [updated] = await db.update(portalSchools).set({ schoolName, address, phone, email, updatedAt: new Date() })
      .where(and(eq(portalSchools.schoolId, profileSchoolId), eq(portalSchools.status, 'approved')))
      .returning({ schoolId: portalSchools.schoolId })
    if (!updated) return NextResponse.json({ error: 'School access is unavailable.' }, { status: 403 })
    return NextResponse.json({ updated: true, school: { id: profileSchoolId, name: schoolName, address, phone, email } }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (body.action === 'assign-database') {
    if (current.account.role !== 'main_admin') {
      return NextResponse.json({ error: 'Only Main Admin can assign school databases.' }, { status: 403 })
    }
    const databaseId = await resolveAssignableDatabaseId(body.databaseId)
    if (!schoolId || !databaseId) {
      return NextResponse.json({ error: 'Choose a valid database to assign this school.' }, { status: 400 })
    }
    const [target] = await db.select().from(portalSchools).where(eq(portalSchools.schoolId, schoolId)).limit(1)
    if (!target) return NextResponse.json({ error: 'School not found.' }, { status: 404 })
    await db
      .update(portalSchools)
      .set({ databaseId, updatedAt: new Date() })
      .where(eq(portalSchools.schoolId, schoolId))
    return NextResponse.json({ updated: true, databaseId }, { headers: { 'Cache-Control': 'no-store' } })
  }

  const removePrincipal = body.action === 'remove-principal'
  const nextStatus = body.action === 'approve' ? 'approved' : body.action === 'reject' ? 'rejected' : body.action === 'suspend' ? 'suspended' : null
  if (!schoolId || (!nextStatus && !removePrincipal)) return NextResponse.json({ error: 'Invalid school status action.' }, { status: 400 })

  const [school] = await db.select().from(portalSchools).where(eq(portalSchools.schoolId, schoolId)).limit(1)
  if (!school) return NextResponse.json({ error: 'School not found.' }, { status: 404 })

  if (removePrincipal) {
    await db.transaction(async (tx) => {
      await tx.update(portalAccounts).set({ active: false, updatedAt: new Date() })
        .where(and(eq(portalAccounts.schoolId, schoolId), eq(portalAccounts.role, 'principal')))
      await tx.delete(portalAuthSessions).where(and(eq(portalAuthSessions.schoolId, schoolId), eq(portalAuthSessions.role, 'principal')))
      await tx.update(portalSchools).set({ principalLoginId: null, principalName: null, updatedAt: new Date() })
        .where(eq(portalSchools.schoolId, schoolId))
    })
    return NextResponse.json({ updated: true, principalDeactivated: true }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (!nextStatus) return NextResponse.json({ error: 'Invalid school status action.' }, { status: 400 })

  await db.transaction(async (tx) => {
    await tx.update(portalSchools).set({ status: nextStatus, approvedByLogin: nextStatus === 'approved' ? current.account.loginId : school.approvedByLogin, updatedAt: new Date() })
      .where(eq(portalSchools.schoolId, schoolId))
    if (nextStatus === 'approved') {
      await tx.update(portalAccounts).set({ active: true, updatedAt: new Date() })
        .where(and(eq(portalAccounts.schoolId, schoolId), eq(portalAccounts.role, 'principal')))
    } else if (nextStatus === 'suspended' || nextStatus === 'rejected') {
      await tx.update(portalAccounts).set({ active: false, updatedAt: new Date() }).where(eq(portalAccounts.schoolId, schoolId))
      await tx.delete(portalAuthSessions).where(eq(portalAuthSessions.schoolId, schoolId))
    }
  })

  return NextResponse.json({ updated: true, status: nextStatus }, { headers: { 'Cache-Control': 'no-store' } })
}
export const POST = guard(handlePOST)
export const PATCH = guard(handlePATCH)
