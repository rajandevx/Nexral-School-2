import { guard } from '@/lib/api-guard'
import { NextResponse } from 'next/server'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalAccounts, portalSchoolData, portalSchools } from '@/lib/db/schema'
import { getPortalSession } from '@/lib/portal-auth'
import { rolloverCompletedClassSessions } from '@/lib/session-rollover'
import {
  getCachedAccountsByLogins,
  getCachedAdminAccounts,
  getCachedAllSchools,
  getCachedApprovedSchools,
  getCachedSchoolActiveAccounts,
  getCachedSchoolById,
  getCachedSchoolData,
  getCachedSchoolsRequestedBy,
} from '@/lib/cache/portal-cache'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const emptyData = { classes: [], teachers: [], students: [], notices: [], lectures: [] }
const roleNames: Record<string, string> = {
  main_admin: 'main',
  sub_admin: 'sub',
  principal: 'principal',
  teacher: 'teacher',
  student: 'student',
  librarian: 'librarian',
  accountant: 'accountant',
}

function toSchool(row: typeof portalSchools.$inferSelect) {
  return {
    id: row.schoolId,
    name: row.schoolName,
    address: row.address,
    phone: row.phone,
    email: row.email,
    principalId: row.principalLoginId ?? '',
    principalName: row.principalName ?? '',
    status: row.status,
    addedByMainId: row.requestedByLogin,
    addedBySubId: null,
    databaseId: row.databaseId || 'default',
    createdAt: (row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt)).toISOString().slice(0, 10),
  }
}

function mapAccount(account: Pick<typeof portalAccounts.$inferSelect, 'loginId' | 'displayName' | 'role' | 'managerLoginId' | 'schoolId' | 'active' | 'mustChangePassword'>) {
  return {
    id: account.loginId,
    name: account.displayName,
    role: roleNames[account.role] ?? account.role,
    parentMainId: account.managerLoginId,
    schoolId: account.schoolId,
    active: account.active,
    mustChangePassword: account.mustChangePassword,
  }
}

function containsSecret(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  if (Array.isArray(value)) return value.some(containsSecret)
  return Object.entries(value).some(([key, child]) => {
    if (key === 'mustChangePassword' && typeof child === 'boolean') return false
    return /password|secret|token|credential/i.test(key) || containsSecret(child)
  })
}

function validSchoolRecords(value: unknown, schoolId: string): value is Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length > 5000) return false
  return value.every((record) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return false
    const id = (record as Record<string, unknown>).schoolId
    return id === undefined || id === schoolId
  })
}

const STRICT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const NOTICE_ID_RE = /^[A-Za-z0-9_-]{1,80}$/
const NOTICE_PHOTO_RE = /^\/api\/(?:portal-files\?id=[0-9a-f-]{36}|upload\?pathname=school-media\/[0-9a-f-]{36})$/i

function invalidNoticeShape(notices: Record<string, unknown>[]): boolean {
  return notices.some((notice) => {
    if (typeof notice.id !== 'string' || !NOTICE_ID_RE.test(notice.id)) return true
    const photo = notice.photoUrl
    if (photo === undefined || photo === '') return false
    return typeof photo !== 'string' || !NOTICE_PHOTO_RE.test(photo)
  })
}

function stableJson(value: unknown): string {
  if (value === null || value === undefined) return 'null'
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}
function normalizeDigitsPhone(val: unknown): string {
  if (typeof val !== 'string' && typeof val !== 'number') return ''
  const raw = String(val).trim()
  if (!raw) return ''
  const d = raw.replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('91') && /^[6-9]/.test(d.slice(2))) return d.slice(2)
  if (d.length === 11 && d.startsWith('0') && /^[6-9]/.test(d.slice(1))) return d.slice(1)
  return d
}

function normalizeSchoolRecordsContact(records: Record<string, unknown>[], strict: boolean): string | null {
  for (const r of records) {
    if (typeof r.phone === 'string' || typeof r.phone === 'number') {
      const rawP = String(r.phone).trim()
      if (strict && rawP && /[a-zA-Z]/.test(rawP)) {
        return 'Phone numbers must contain only digits.'
      }
      const digits = normalizeDigitsPhone(rawP)
      if (strict && rawP && (digits.length < 7 || digits.length > 15)) {
        return 'Phone numbers must be 7 to 15 digits.'
      }
      r.phone = digits
    }
    if (typeof r.email === 'string') {
      const mail = r.email.trim().toLowerCase()
      if (strict && mail && !STRICT_EMAIL_RE.test(mail)) {
        return `Invalid email address: ${r.email.slice(0, 60)}`
      }
      if (!mail || STRICT_EMAIL_RE.test(mail)) {
        r.email = mail
      }
    }
  }
  return null
}

async function handleGET() {
  const current = await getPortalSession()
  if (current?.account.mustChangePassword) {
    return NextResponse.json({ error: 'Change your initial password before using the portal.', code: 'PASSWORD_CHANGE_REQUIRED' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
  }
  if (!current) {
    const approved = await getCachedApprovedSchools()
    return NextResponse.json({ data: {
      admins: [],
      schools: approved.map((school) => ({ id: school.schoolId, name: school.schoolName, status: school.status })),
      ...emptyData,
    } }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  }

  const { account } = current
  if (['main_admin', 'sub_admin'].includes(account.role)) {
    const visibleSchools: typeof portalSchools.$inferSelect[] = account.role === 'main_admin'
      ? await getCachedAllSchools()
      : await getCachedSchoolsRequestedBy(account.loginId)

    const adminLogins = [account.loginId, account.managerLoginId].filter((loginId): loginId is string => Boolean(loginId))
    const admins = account.role === 'main_admin'
      ? await getCachedAdminAccounts()
      : (await getCachedAccountsByLogins(adminLogins)).filter((candidate) => candidate.active === true)
    const submitterIds = Array.from(new Set(visibleSchools.map((school) => school.requestedByLogin)))
    const requesters = (await getCachedAccountsByLogins(submitterIds))
      .map((requester) => ({
        loginId: requester.loginId,
        role: requester.role,
        managerLoginId: requester.managerLoginId,
      }))
    const requesterByLogin = new Map(requesters.map((requester) => [requester.loginId, requester]))
    const adminSchools = visibleSchools.map((school) => {
      const requester = requesterByLogin.get(school.requestedByLogin)
      const isSubRequest = requester?.role === 'sub_admin'
      return {
        ...toSchool(school),
        addedByMainId: isSubRequest ? requester.managerLoginId : school.requestedByLogin,
        addedBySubId: isSubRequest ? requester.loginId : null,
      }
    })
    return NextResponse.json({ data: { admins: admins.map(mapAccount), schools: adminSchools, ...emptyData } }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  }

  if (!account.schoolId) return NextResponse.json({ error: 'School access is not configured.' }, { status: 403 })

  const schoolId = account.schoolId
  const [school, stored, accounts] = await Promise.all([
    getCachedSchoolById(schoolId),
    getCachedSchoolData(schoolId),
    getCachedSchoolActiveAccounts(schoolId),
  ])
  if (!school || school.status !== 'approved') return NextResponse.json({ error: 'School access is unavailable.' }, { status: 403 })

  let saved = (stored?.data ?? emptyData) as Record<string, unknown>
  const rollover = rolloverCompletedClassSessions(saved)
  if (rollover.changed) {
    saved = rollover.data
    await db.transaction(async (tx) => {
      const [latest] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, schoolId)).for('update')
      const latestData = (latest?.data ?? {}) as Record<string, unknown>
      const fresh = rolloverCompletedClassSessions(latestData)
      if (fresh.changed) {
        await tx
          .update(portalSchoolData)
          .set({ data: fresh.data, updatedAt: new Date() })
          .where(eq(portalSchoolData.schoolId, schoolId))
      }
    })
  }
  const savedTeachers = Array.isArray(saved.teachers) ? saved.teachers as Record<string, unknown>[] : []
  const savedStudents = Array.isArray(saved.students) ? saved.students as Record<string, unknown>[] : []
  const savedClasses = Array.isArray(saved.classes) ? saved.classes as Record<string, unknown>[] : []
  const safeProfile = (profile: Record<string, unknown> | undefined) => {
    if (!profile) return {}
    return Object.fromEntries(Object.entries(profile).filter(([key]) => !/password|secret|token|credential|role|active|parentMainId|mustChangePassword|loginId/i.test(key)))
  }
  const ownTeacherProfile = savedTeachers.find((profile) => profile.id === account.loginId)
  const ownStudentProfile = savedStudents.find((profile) => profile.adm === account.loginId || profile.id === account.loginId)
  const teacherAccounts = accounts.filter((item) => item.role === 'teacher' && (account.role === 'principal' || account.role === 'accountant' || item.loginId === account.loginId))
  const teacherClassId = ownTeacherProfile?.assignedClassId
  const studentAccounts = accounts.filter((item) => item.role === 'student' && (
    account.role === 'principal' || account.role === 'accountant' || item.loginId === account.loginId ||
    (account.role === 'teacher' && Boolean(teacherClassId) && savedStudents.some((profile) =>
      (profile.adm === item.loginId || profile.id === item.loginId) && profile.classId === teacherClassId
    ))
  ))
  const teachers = teacherAccounts.map((item) => ({
    ...mapAccount(item),
    ...safeProfile(savedTeachers.find((profile) => profile.id === item.loginId)),
    id: item.loginId,
    name: item.displayName,
    schoolId: item.schoolId,
  }))
  const savedServices = saved && typeof saved === 'object' && 'services' in saved && saved.services && typeof saved.services === 'object'
    ? saved.services as Record<string, unknown>
    : null
  const savedFees = Array.isArray(savedServices?.fees) ? savedServices.fees as Record<string, unknown>[] : []
  const currMonthKey = new Date().toISOString().slice(0, 7)

  const students = studentAccounts.map((item) => {
    const profile = safeProfile(savedStudents.find((entry) => entry.adm === item.loginId || entry.id === item.loginId))
    const ownFees = savedFees.filter((fee) => fee.studentAdm === item.loginId)
    let liveFeeFields: Record<string, unknown> = {}
    if (ownFees.length) {
      const unpaid = ownFees.filter((fee) => !fee.paid)
      const paid = ownFees.filter((fee) => fee.paid)
      const totalPending = unpaid.reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)
      const currPending = unpaid.filter((fee) => !fee.month || fee.month === currMonthKey).reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)
      const paidTotal = paid.reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)
      const receiptGroups = new Map<string, { id: string; title: string; date: string; amount: number }>()
      for (const fee of paid) {
        const key = typeof fee.receiptNo === 'string' && fee.receiptNo ? fee.receiptNo : `${String(fee.month || 'undated')}:${String(fee.paidAt || fee.id || '')}`
        const m = /^(\d{4})-(\d{2})$/.exec(String(fee.month || ''))
        const title = m ? `${new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} Fee` : 'School Fee'
        const entry = receiptGroups.get(key) || {
          id: typeof fee.receiptNo === 'string' && fee.receiptNo ? fee.receiptNo : key,
          title,
          date: typeof fee.paidAt === 'string' && fee.paidAt ? fee.paidAt.slice(0, 10) : currMonthKey,
          amount: 0,
        }
        entry.amount += Number(fee.amount) || 0
        receiptGroups.set(key, entry)
      }
      liveFeeFields = {
        dueAmount: `INR ${totalPending.toLocaleString('en-IN')}.00`,
        currentMonthDue: `INR ${currPending.toLocaleString('en-IN')}.00`,
        paidAmount: paidTotal,
        lastFeeSync: totalPending === 0 && paidTotal > 0
          ? 'All fees paid'
          : currPending === 0 && totalPending > 0
            ? 'Current month paid'
            : `INR ${totalPending.toLocaleString('en-IN')} pending`,
        receipts: [...receiptGroups.values()]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((r) => ({ id: r.id, title: r.title, date: r.date, amount: `INR ${r.amount.toLocaleString('en-IN')}.00` })),
      }
    }
    return {
      ...mapAccount(item),
      ...profile,
      ...liveFeeFields,
      id: item.loginId,
      adm: item.loginId,
      name: item.displayName,
      schoolId: item.schoolId,
    }
  })
  const allowedClassId = account.role === 'teacher'
    ? ownTeacherProfile?.assignedClassId
    : account.role === 'student' ? ownStudentProfile?.classId : null
  const classes = account.role === 'principal' || account.role === 'accountant'
    ? savedClasses
    : allowedClassId ? savedClasses.filter((item) => item.id === allowedClassId) : []

  const savedExtras = saved && typeof saved === 'object' && 'extras' in saved && saved.extras && typeof saved.extras === 'object'
    ? saved.extras as Record<string, unknown>
    : null
  const principalPhotoUrl = typeof savedExtras?.principalPhotoUrl === 'string' ? savedExtras.principalPhotoUrl : ''

  normalizeSchoolRecordsContact(teachers, false)
  normalizeSchoolRecordsContact(students, false)

  const data = {
    admins: [],
    schools: [{ ...toSchool(school), phone: normalizeDigitsPhone(school.phone), principalPhotoUrl }],
    classes,
    teachers,
    students,
    notices: Array.isArray(saved.notices)
      ? saved.notices.filter((notice) => account.role !== 'student' || !notice || typeof notice !== 'object' ||
          !('targetAudience' in notice) || notice.targetAudience === 'ALL' || notice.targetAudience === ownStudentProfile?.classId)
      : [],
    lectures: (Array.isArray(saved.lectures) ? saved.lectures as Record<string, unknown>[] : [])
      .filter((lecture) => {
        if (account.role === 'principal' || account.role === 'accountant') return true
        if (account.role === 'teacher') {
          const matchesOwn = lecture.teacherId === account.loginId || (ownTeacherProfile?.name && lecture.faculty === ownTeacherProfile.name)
          const matchesAssigned = Boolean(allowedClassId) && lecture.classId === allowedClassId
          return Boolean(matchesOwn || matchesAssigned)
        }
        return Boolean(allowedClassId && lecture.classId === allowedClassId)
      }),
  }
  return NextResponse.json({ data, account: { ...mapAccount(account), role: roleNames[account.role], schoolId: account.schoolId } }, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  })
}

async function handlePUT(request: Request) {
  const current = await getPortalSession()
  if (!current) return NextResponse.json({ error: 'Sign in to save school data.' }, { status: 401 })
  if (!['principal', 'teacher', 'accountant'].includes(current.account.role) || !current.account.schoolId) {
    return NextResponse.json({ error: 'Your role cannot update school records.' }, { status: 403 })
  }

  let body: { data?: Record<string, unknown> }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }
  const data = body?.data
  const schoolId = current.account.schoolId
  if (!data || typeof data !== 'object' || Array.isArray(data) || containsSecret(data) ||
      JSON.stringify(data).length > 1_000_000 ||
      !validSchoolRecords(data.classes, schoolId) ||
      !validSchoolRecords(data.teachers, schoolId) ||
      !validSchoolRecords(data.students, schoolId) ||
      !validSchoolRecords(data.notices, schoolId) ||
      (data.lectures !== undefined && !validSchoolRecords(data.lectures, schoolId))) {
    return NextResponse.json({ error: 'School data is invalid or contains protected fields.' }, { status: 400 })
  }
  if (invalidNoticeShape(data.notices as Record<string, unknown>[])) {
    return NextResponse.json({ error: 'Every notice needs a simple ID (letters, numbers, dashes) and an uploaded photo URL.' }, { status: 400 })
  }

  const contactErr =
    normalizeSchoolRecordsContact(data.teachers, true) ||
    normalizeSchoolRecordsContact(data.students, true)
  if (contactErr) {
    return NextResponse.json({ error: contactErr }, { status: 400 })
  }

  const [stored] = await db.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, schoolId)).limit(1)
  const incomingLectures = Array.isArray(data.lectures) ? data.lectures as Record<string, unknown>[] : null
  let nextData: Record<string, unknown> = { classes: data.classes, teachers: data.teachers, students: data.students, notices: data.notices }
  if (incomingLectures) nextData.lectures = incomingLectures
  if (current.account.role === 'accountant') {
    const prevExtras = stored?.data?.extras && typeof stored.data.extras === 'object' ? (stored.data.extras as Record<string, unknown>) : {}
    const staffProfiles = prevExtras.staffProfiles && typeof prevExtras.staffProfiles === 'object' ? (prevExtras.staffProfiles as Record<string, Record<string, unknown>>) : {}
    if (staffProfiles[current.account.loginId]?.locked) {
      return NextResponse.json({ error: 'Your profile is locked by the Principal. Use Console chat to message the Principal.' }, { status: 403 })
    }
  }
  if (current.account.role === 'teacher') {
    const previous = stored?.data ?? emptyData
    const previousTeachers = Array.isArray(previous.teachers) ? previous.teachers as Record<string, unknown>[] : []
    const teacherProfile = previousTeachers.find((profile) => profile.id === current.account.loginId)
    if (teacherProfile?.locked) {
      return NextResponse.json({ error: 'Your profile is locked by the Principal. Use Console chat to message the Principal.' }, { status: 403 })
    }
    const assignedClassId = typeof teacherProfile?.assignedClassId === 'string' && teacherProfile.assignedClassId.trim()
      ? teacherProfile.assignedClassId.trim()
      : ''
    if (!Array.isArray(data.teachers) || data.teachers.some((record) => record.id !== current.account.loginId)) {
      return NextResponse.json({ error: 'Teachers may only update their own faculty record.' }, { status: 403 })
    }
    if (assignedClassId) {
      if (!Array.isArray(data.classes) || data.classes.some((record) => record.id !== assignedClassId)) {
        return NextResponse.json({ error: 'Teacher updates must stay within the assigned class.' }, { status: 403 })
      }
    } else if (Array.isArray(data.classes) && data.classes.length > 0) {
      return NextResponse.json({ error: 'Unassigned teachers cannot modify class records.' }, { status: 403 })
    }

    const existingClasses = Array.isArray(previous.classes) ? previous.classes as Record<string, unknown>[] : []
    const existingStudents = Array.isArray(previous.students) ? previous.students : []
    const incomingNotices = data.notices as Record<string, unknown>[]
    const incomingTeachers = data.teachers as Record<string, unknown>[]
    const isTeacherAuthor = (author: unknown) => author === current.account.displayName || author === `${current.account.displayName} (Faculty)`
    if (incomingNotices.some((notice) => !isTeacherAuthor(notice.author))) {
      return NextResponse.json({ error: 'Teachers may only publish or update their own notices.' }, { status: 403 })
    }
    const notices = new Map<string, Record<string, unknown>>()
    const incomingNoticeIds = new Set(incomingNotices.filter((notice) => typeof notice.id === 'string').map((notice) => notice.id as string))
    for (const notice of Array.isArray(previous.notices) ? previous.notices as Record<string, unknown>[] : []) {
      if (typeof notice.id === 'string' && (isTeacherAuthor(notice.author) ? incomingNoticeIds.has(notice.id) : true)) {
        notices.set(notice.id, notice)
      }
    }
    for (const notice of incomingNotices) {
      if (typeof notice.id !== 'string') return NextResponse.json({ error: 'Every notice must have an ID.' }, { status: 400 })
      const existing = notices.get(notice.id)
      if (existing && !isTeacherAuthor(existing.author)) {
        return NextResponse.json({ error: 'Teachers cannot modify another author’s notice.' }, { status: 403 })
      }
      notices.set(notice.id, notice)
    }
    // Preserve previous.lectures unconditionally — only Principal and Accountant may design timetables.
    const previousLectures = Array.isArray(previous.lectures) ? previous.lectures as Record<string, unknown>[] : []
    const mergedTeacher = incomingTeachers[0]
      ? {
          ...teacherProfile,
          ...incomingTeachers[0],
          id: current.account.loginId,
          assignedClassId,
          locked: Boolean(teacherProfile?.locked),
        }
      : teacherProfile
    nextData = {
      classes: assignedClassId
        ? [...existingClasses.filter((record) => record.id !== assignedClassId), ...data.classes]
        : existingClasses,
      teachers: mergedTeacher
        ? previousTeachers.map((profile) => profile.id === current.account.loginId ? mergedTeacher : profile)
        : previousTeachers,
      students: existingStudents,
      notices: Array.from(notices.values()),
      lectures: previousLectures,
    }
  } else if (current.account.role === 'accountant') {
    const previous = stored?.data ?? emptyData
    nextData = {
      classes: data.classes,
      teachers: Array.isArray(previous.teachers) ? previous.teachers : [],
      students: data.students,
      notices: Array.isArray(previous.notices) ? previous.notices : [],
      lectures: incomingLectures ?? (Array.isArray(previous.lectures) ? previous.lectures : []),
    }
  }

  const storedData = (stored?.data ?? {}) as Record<string, unknown>
  const unchanged = Object.keys(nextData).every(
    (key) => stableJson(storedData[key] ?? null) === stableJson(nextData[key] ?? null),
  )
  if (unchanged) {
    return NextResponse.json({ saved: true, unchanged: true }, { headers: { 'Cache-Control': 'no-store' } })
  }

  await db.insert(portalSchoolData).values({ schoolId, data: nextData, updatedAt: new Date() })
    .onConflictDoUpdate({ target: portalSchoolData.schoolId, set: { data: sql`${portalSchoolData.data} || ${JSON.stringify(nextData)}::jsonb`, updatedAt: new Date() } })

  return NextResponse.json({ saved: true }, { headers: { 'Cache-Control': 'no-store' } })
}
export const GET = guard(handleGET)
export const PUT = guard(handlePUT)
