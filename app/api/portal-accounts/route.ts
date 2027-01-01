import { guard } from '@/lib/api-guard'
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalAccounts, portalAuthSessions, portalSchoolData } from '@/lib/db/schema'
import { getPortalSession, hashPassword } from '@/lib/portal-auth'
import { recordSchoolUserPassword } from '@/lib/portal-password-store'
import { getCachedSchoolActiveAccounts } from '@/lib/cache/portal-cache'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

async function handleGET() {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  if (current.account.role !== 'principal' || !current.account.schoolId) {
    return NextResponse.json({ error: 'Only the Principal can view school accounts.' }, { status: 403 })
  }
  const activeAccounts = await getCachedSchoolActiveAccounts(current.account.schoolId)
  const rows = activeAccounts.map(({ loginId, displayName, role, active, mustChangePassword, updatedAt }) => ({
    loginId, displayName, role, active, mustChangePassword, updatedAt,
  }))
  const order: Record<string, number> = { principal: 0, accountant: 1, librarian: 2, teacher: 3, student: 4 }
  rows.sort((a, b) => (order[a.role] ?? 9) - (order[b.role] ?? 9) || a.displayName.localeCompare(b.displayName))
  return NextResponse.json({ accounts: rows }, { headers: { 'Cache-Control': 'no-store' } })
}

async function handlePOST(request: Request) {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword) return NextResponse.json({ error: 'Sign in and change your initial password before creating an account.' }, { status: 401 })

  let body: { loginId?: string; displayName?: string; password?: string; role?: string; managerLoginId?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const loginId = body.loginId?.trim().slice(0, 120)
  const displayName = body.displayName?.trim().slice(0, 160)
  const password = body.password
  const requestedRole = body.role
  let role = ''
  let schoolId: string | null = null
  let managerLoginId: string | null = null

  if (current.account.role === 'principal' && ['teacher', 'student', 'librarian', 'accountant'].includes(requestedRole ?? '')) {
    role = requestedRole!
    schoolId = current.account.schoolId
  } else if (current.account.role === 'accountant' && requestedRole === 'student') {
    role = 'student'
    schoolId = current.account.schoolId
  } else if (current.account.role === 'main_admin' && requestedRole === 'sub_admin') {
    role = 'sub_admin'
    managerLoginId = current.account.loginId
  } else {
    return NextResponse.json({ error: 'Your role is not allowed to create this account.' }, { status: 403 })
  }

  if (!loginId || !displayName || typeof password !== 'string' || password.length < 4 || password.length > 256) {
    return NextResponse.json({ error: 'Enter a login ID, display name, and a password of at least 4 characters.' }, { status: 400 })
  }

  const [existing] = await db.select({ id: portalAccounts.id }).from(portalAccounts).where(and(
    sql`coalesce(${portalAccounts.schoolId}, '') = coalesce(${schoolId}, '')`,
    sql`lower(${portalAccounts.loginId}) = lower(${loginId})`,
  )).limit(1)
  if (existing) return NextResponse.json({ error: 'That login ID is already in use for this account scope.' }, { status: 409 })

  try {
    await db.insert(portalAccounts).values({
      id: randomUUID(),
      loginId,
      displayName,
      role,
      schoolId,
      managerLoginId,
      createdByLogin: current.account.loginId,
      passwordHash: await hashPassword(password),
      active: true,
      mustChangePassword: false,
    })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'That login ID is already in use for this account scope.' }, { status: 409 })
    }
    throw error
  }

  if (schoolId) {
    await recordSchoolUserPassword(schoolId, loginId, password)
  }

  return NextResponse.json({ created: true, loginId, role }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
}

async function getManagedAccount(loginId: string, actor: NonNullable<Awaited<ReturnType<typeof getPortalSession>>>['account'], action = '') {
  const scope = (actor.role === 'principal' || actor.role === 'teacher') && actor.schoolId
    ? eq(portalAccounts.schoolId, actor.schoolId)
    : isNull(portalAccounts.schoolId)
  const [target] = await db.select().from(portalAccounts).where(and(
    sql`lower(${portalAccounts.loginId}) = lower(${loginId})`,
    scope,
  )).limit(1)
  if (!target || target.id === actor.id) return null

  if (actor.role === 'principal') {
    return target.schoolId === actor.schoolId && ['teacher', 'student', 'librarian', 'accountant'].includes(target.role) ? target : null
  }
  if (actor.role === 'teacher' && action === 'reset-password') {
    if (!actor.schoolId || target.schoolId !== actor.schoolId || target.role !== 'student') return null
    const [schoolRow] = await db.select({ data: portalSchoolData.data }).from(portalSchoolData).where(eq(portalSchoolData.schoolId, actor.schoolId)).limit(1)
    const data = (schoolRow?.data ?? {}) as Record<string, unknown>
    const teachers = Array.isArray(data.teachers) ? (data.teachers as Record<string, unknown>[]) : []
    const students = Array.isArray(data.students) ? (data.students as Record<string, unknown>[]) : []
    const teacherProfile = teachers.find((t) => t.id === actor.loginId)
    if (!teacherProfile || teacherProfile.locked) return null
    const assignedClassId = typeof teacherProfile.assignedClassId === 'string' ? teacherProfile.assignedClassId : ''
    if (!assignedClassId) return null
    const studentProfile = students.find((s) => String(s.adm ?? s.id ?? '').toLowerCase() === target.loginId.toLowerCase())
    return studentProfile && studentProfile.classId === assignedClassId ? target : null
  }
  if (actor.role === 'main_admin') {
    return target.role === 'sub_admin' ? target : null
  }
  return null
}

async function handlePATCH(request: Request) {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword) return NextResponse.json({ error: 'Sign in and change your initial password before managing accounts.' }, { status: 401 })
  let body: { loginId?: string; action?: string; displayName?: string; password?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  const loginId = body.loginId?.trim()
  const action = body.action?.trim() || ''
  const target = loginId ? await getManagedAccount(loginId, current.account, action) : null
  if (!target) return NextResponse.json({ error: 'This account is outside your management scope.' }, { status: 403 })

  if (action === 'rename') {
    const displayName = body.displayName?.trim().slice(0, 160)
    if (!displayName) return NextResponse.json({ error: 'Enter a display name.' }, { status: 400 })
    await db.update(portalAccounts).set({ displayName, updatedAt: new Date() }).where(eq(portalAccounts.id, target.id))
    return NextResponse.json({ updated: true })
  }

  if (action === 'reset-password') {
    if (typeof body.password !== 'string' || body.password.length < 4 || body.password.length > 256) {
      return NextResponse.json({ error: 'Use a password between 4 and 256 characters.' }, { status: 400 })
    }
    await db.update(portalAccounts).set({ passwordHash: await hashPassword(body.password), mustChangePassword: false, updatedAt: new Date() })
      .where(eq(portalAccounts.id, target.id))
    await db.delete(portalAuthSessions).where(eq(portalAuthSessions.accountId, target.id))
    if (target.schoolId) {
      await recordSchoolUserPassword(target.schoolId, target.loginId, body.password)
    }
    return NextResponse.json({ updated: true, mustChangePassword: false })
  }

  return NextResponse.json({ error: 'Unsupported account action.' }, { status: 400 })
}

async function handleDELETE(request: Request) {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword) return NextResponse.json({ error: 'Sign in and change your initial password before managing accounts.' }, { status: 401 })
  const loginId = new URL(request.url).searchParams.get('loginId')?.trim()
  const target = loginId ? await getManagedAccount(loginId, current.account) : null
  if (!target) return NextResponse.json({ error: 'This account is outside your management scope.' }, { status: 403 })

  await db.update(portalAccounts).set({ active: false, updatedAt: new Date() }).where(eq(portalAccounts.id, target.id))
  await db.delete(portalAuthSessions).where(eq(portalAuthSessions.accountId, target.id))
  return NextResponse.json({ deactivated: true })
}
export const GET = guard(handleGET)
export const POST = guard(handlePOST)
export const PATCH = guard(handlePATCH)
export const DELETE = guard(handleDELETE)
