import { guard } from '@/lib/api-guard'
import { randomUUID, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalAccounts, portalAuthSessions, portalSchoolData, portalSchools } from '@/lib/db/schema'
import { getPortalSession, hashPassword, verifyPassword } from '@/lib/portal-auth'
import { ensureMonthlySubscriptionAndReminder } from '@/lib/school-billing'
import { rolloverCompletedClassSessions } from '@/lib/session-rollover'
import {
  getCachedPlatformBranding,
  getCachedPlatformRawData,
  getCachedSchoolActiveAccounts,
  getCachedSchoolById,
  getCachedSchoolData,
} from '@/lib/cache/portal-cache'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

type Rec = Record<string, unknown>
type Extras = {
  classwork: Rec[]
  duties: Rec[]
  onlineTests: Rec[]
  mcqBank: Rec[]
  onlineTestSubmissions: Rec[]
  homeworkDone: Rec
  events: Rec[]
  teachers?: Rec[]
  staffDirectory?: Rec[]
  chatStudents?: Rec[]
  schoolPrincipal?: Rec | null
  classes: Rec[]
  leaves: Rec[]
  profileRequests: Rec[]
  transport: Record<string, Rec>
  drivers: Rec[]
  elibrary: Rec[]
  exams: Rec[]
  results: Rec[]
  notifications: Rec[]
  messages: Rec[]
  genders: Record<string, string>
  attendanceSubmissions: Rec[]
  subscription: Rec[]
  schoolPricing?: Rec
  urgentAnnouncement?: Rec | null
  teacherLocked?: boolean
  studentLocked?: boolean
  staffLocked?: boolean
  profileLocked?: boolean
  staffProfiles?: Record<string, Rec>
  secureFolder?: Rec
  secureFolderSummary?: Rec
  readNoticeIds?: Record<string, string[]>
  myReadNoticeIds?: string[]
  pendingPayments?: Rec[]
  pendingSubscriptionOrders?: Rec[]
  principalPhotoUrl?: string
  principalProfile?: Rec
  schoolLocation?: Rec | null
  staffAttendance?: Record<string, Record<string, Rec>>
  resultTemplates?: Rec[]
  activeResultTemplateId?: string
  homeworkSubmissions?: Rec[]
  archivedNotes?: Rec[]
  sessionPromotions?: Rec[]
  expenses?: Rec[]
  expenseCategories?: Rec[]
  quickAccessLayouts?: Record<string, Record<string, Rec[]>>
}

const emptyExtras = (): Extras => ({ classwork: [], duties: [], onlineTests: [], mcqBank: [], onlineTestSubmissions: [], homeworkDone: {}, events: [], classes: [], leaves: [], profileRequests: [], transport: {}, drivers: [], elibrary: [], exams: [], results: [], notifications: [], messages: [], genders: {}, attendanceSubmissions: [], subscription: [], schoolPricing: undefined, urgentAnnouncement: null, staffProfiles: {}, secureFolder: {}, readNoticeIds: {}, pendingPayments: [], pendingSubscriptionOrders: [], principalPhotoUrl: '', principalProfile: {}, schoolLocation: null, staffAttendance: {}, resultTemplates: [], activeResultTemplateId: 'default', homeworkSubmissions: [], archivedNotes: [], sessionPromotions: [], expenses: [], expenseCategories: [], quickAccessLayouts: {} })
function extrasFrom(value: unknown): Extras {
  const base = emptyExtras()
  if (!value || typeof value !== 'object') return base
  const v = value as Partial<Extras>
  return {
    classwork: Array.isArray(v.classwork) ? v.classwork : base.classwork,
    duties: Array.isArray(v.duties) ? v.duties : base.duties,
    onlineTests: Array.isArray(v.onlineTests) ? v.onlineTests : base.onlineTests,
    mcqBank: Array.isArray(v.mcqBank) ? v.mcqBank : base.mcqBank,
    onlineTestSubmissions: Array.isArray(v.onlineTestSubmissions) ? v.onlineTestSubmissions : base.onlineTestSubmissions,
    homeworkDone: v.homeworkDone && typeof v.homeworkDone === 'object' && !Array.isArray(v.homeworkDone) ? (v.homeworkDone as Rec) : base.homeworkDone,
    events: Array.isArray(v.events) ? v.events : base.events,
    classes: Array.isArray(v.classes) ? v.classes : base.classes,
    leaves: Array.isArray(v.leaves) ? v.leaves : base.leaves,
    profileRequests: Array.isArray(v.profileRequests) ? v.profileRequests : base.profileRequests,
    transport: v.transport && typeof v.transport === 'object' && !Array.isArray(v.transport) ? v.transport : base.transport,
    drivers: Array.isArray(v.drivers) ? v.drivers : base.drivers,
    elibrary: Array.isArray(v.elibrary) ? v.elibrary : base.elibrary,
    exams: Array.isArray(v.exams) ? v.exams : base.exams,
    results: Array.isArray(v.results) ? v.results : base.results,
    notifications: Array.isArray(v.notifications) ? v.notifications : base.notifications,
    messages: Array.isArray(v.messages) ? v.messages : base.messages,
    genders: v.genders && typeof v.genders === 'object' && !Array.isArray(v.genders) ? v.genders : base.genders,
    attendanceSubmissions: Array.isArray(v.attendanceSubmissions) ? v.attendanceSubmissions : base.attendanceSubmissions,
    subscription: Array.isArray(v.subscription) ? v.subscription : base.subscription,
    schoolPricing: v.schoolPricing && typeof v.schoolPricing === 'object' && !Array.isArray(v.schoolPricing) ? (v.schoolPricing as Rec) : undefined,
    urgentAnnouncement: v.urgentAnnouncement && typeof v.urgentAnnouncement === 'object' && !Array.isArray(v.urgentAnnouncement) ? v.urgentAnnouncement : null,
    staffProfiles: v.staffProfiles && typeof v.staffProfiles === 'object' && !Array.isArray(v.staffProfiles) ? (v.staffProfiles as Record<string, Rec>) : {},
    secureFolder: v.secureFolder && typeof v.secureFolder === 'object' && !Array.isArray(v.secureFolder) ? (v.secureFolder as Rec) : {},
    readNoticeIds: v.readNoticeIds && typeof v.readNoticeIds === 'object' && !Array.isArray(v.readNoticeIds) ? (v.readNoticeIds as Record<string, string[]>) : {},
    pendingPayments: Array.isArray(v.pendingPayments) ? v.pendingPayments : base.pendingPayments,
    pendingSubscriptionOrders: Array.isArray(v.pendingSubscriptionOrders) ? v.pendingSubscriptionOrders : base.pendingSubscriptionOrders,
    principalPhotoUrl: typeof v.principalPhotoUrl === 'string' ? v.principalPhotoUrl : '',
    principalProfile: v.principalProfile && typeof v.principalProfile === 'object' && !Array.isArray(v.principalProfile) ? (v.principalProfile as Rec) : {},
    schoolLocation: v.schoolLocation && typeof v.schoolLocation === 'object' && !Array.isArray(v.schoolLocation) ? (v.schoolLocation as Rec) : null,
    staffAttendance: v.staffAttendance && typeof v.staffAttendance === 'object' && !Array.isArray(v.staffAttendance) ? (v.staffAttendance as Record<string, Record<string, Rec>>) : {},
    resultTemplates: Array.isArray(v.resultTemplates) ? v.resultTemplates : [],
    activeResultTemplateId: typeof v.activeResultTemplateId === 'string' && v.activeResultTemplateId.trim() ? v.activeResultTemplateId.trim() : 'default',
    homeworkSubmissions: Array.isArray(v.homeworkSubmissions) ? v.homeworkSubmissions : [],
    archivedNotes: Array.isArray(v.archivedNotes) ? v.archivedNotes : [],
    sessionPromotions: Array.isArray(v.sessionPromotions) ? v.sessionPromotions : [],
    expenses: Array.isArray(v.expenses) ? v.expenses : [],
    expenseCategories: Array.isArray(v.expenseCategories) ? v.expenseCategories : [],
    quickAccessLayouts: v.quickAccessLayouts && typeof v.quickAccessLayouts === 'object' && !Array.isArray(v.quickAccessLayouts) ? (v.quickAccessLayouts as Record<string, Record<string, Rec[]>>) : {},
  }
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function sanitizeResultTemplateConfig(raw: unknown): Rec {
  const c = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Rec) : {}
  const fieldsRaw = c.showFields && typeof c.showFields === 'object' && !Array.isArray(c.showFields) ? (c.showFields as Rec) : {}
  const accent = text(c.accentColor, 20)
  const safeAccent = /^#[0-9a-fA-F]{3,8}$/.test(accent) ? accent : '#0f766e'
  const borderStyle = ['classic', 'double', 'modern', 'minimal'].includes(text(c.borderStyle, 20)) ? text(c.borderStyle, 20) : 'classic'
  const fontFamily = ['helvetica', 'times', 'courier'].includes(text(c.fontFamily, 20)) ? text(c.fontFamily, 20) : 'helvetica'
  const photoPosition = text(c.photoPosition, 10) === 'left' ? 'left' : 'right'
  const passMarkPct = Math.min(100, Math.max(1, Math.round(Number(c.passMarkPct ?? 33) || 33)))
  const watermarkOpacity = Math.min(35, Math.max(0, Math.round(Number(c.watermarkOpacity ?? 8) || 0)))
  return {
    headerTitle: text(c.headerTitle, 100) || 'PROGRESS REPORT CARD',
    subtitle: text(c.subtitle, 140),
    academicSession: text(c.academicSession, 40) || '2026-27',
    accentColor: safeAccent,
    borderStyle,
    fontFamily,
    watermarkText: text(c.watermarkText, 60),
    watermarkOpacity,
    showLetterhead: c.showLetterhead !== false,
    photoPosition,
    showStudentPhoto: c.showStudentPhoto !== false,
    showFields: {
      name: fieldsRaw.name !== false,
      rollNo: fieldsRaw.rollNo !== false,
      classSection: fieldsRaw.classSection !== false,
      fatherName: fieldsRaw.fatherName !== false,
      admNo: Boolean(fieldsRaw.admNo),
      dob: Boolean(fieldsRaw.dob),
    },
    showGrade: c.showGrade !== false,
    showPercentage: c.showPercentage !== false,
    showRemarks: c.showRemarks !== false,
    showPassFail: c.showPassFail !== false,
    passMarkPct,
    showPrincipalSignature: c.showPrincipalSignature !== false,
    showTeacherSignature: Boolean(c.showTeacherSignature),
    showParentSignature: Boolean(c.showParentSignature),
    footerNote: text(c.footerNote, 240) || 'This is a computer-generated report card issued by the school.',
  }
}

const DEFAULT_SECURE_FOLDER_CODE = '9900'
function maskSecret(val: unknown): string {
  const s = typeof val === 'string' ? val.trim() : ''
  if (!s) return ''
  return s.length <= 4 ? '••••' : `••••${s.slice(-4)}`
}
function sanitizeSecureFolder(raw: Rec | undefined): Rec {
  const sf = raw && typeof raw === 'object' ? raw : {}
  const waKey = typeof sf.whatsappApiKey === 'string' ? sf.whatsappApiKey : ''
  const pgKey = typeof sf.paymentGatewayKey === 'string' ? sf.paymentGatewayKey : ''
  const qr = typeof sf.paymentQrUrl === 'string' && fileUrl(sf.paymentQrUrl) ? sf.paymentQrUrl : ''
  return {
    hasCustomPassword: Boolean(sf.passwordHash),
    onlinePaymentsEnabled: Boolean(sf.onlinePaymentsEnabled),
    upiId: text(sf.upiId, 120),
    paymentQrUrl: qr,
    schoolPhone: text(sf.schoolPhone, 30),
    whatsappApiUrl: text(sf.whatsappApiUrl, 400),
    hasWhatsappKey: Boolean(waKey),
    whatsappKeyMask: maskSecret(waKey),
    paymentGatewayId: text(sf.paymentGatewayId, 160),
    hasPaymentKey: Boolean(pgKey),
    paymentGatewayKeyMask: maskSecret(pgKey),
    updatedAt: text(sf.updatedAt, 60),
    updatedBy: text(sf.updatedBy, 120),
  }
}
async function verifySecureFolderPassword(input: unknown, sf: Rec | undefined): Promise<boolean> {
  const raw = typeof input === 'string' ? input.trim() : ''
  if (!raw || raw.length > 128) return false
  const storedHash = sf && typeof sf.passwordHash === 'string' ? sf.passwordHash : ''
  if (storedHash) return verifyPassword(raw, storedHash)
  const a = Buffer.from(raw, 'utf8')
  const b = Buffer.from(DEFAULT_SECURE_FOLDER_CODE, 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}

const text = (value: unknown, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const validDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}
const MESSAGE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000
const pruneExpiredMessages = (messages: Rec[]): Rec[] => {
  const cutoff = Date.now() - MESSAGE_RETENTION_MS
  return messages.filter((m) => {
    const created = Date.parse(String(m?.createdAt || ''))
    return Number.isFinite(created) && created >= cutoff
  })
}
const validPhotoUrl = (value: unknown) => {
  const raw = typeof value === 'string' ? value.trim().slice(0, 120000) : ''
  if (!raw) return ''
  if (/^\/api\/portal-files\?id=[0-9a-f-]{36}$/i.test(raw)) return raw
  if (/^https?:\/\/[^\s"'<>]+$/i.test(raw)) return raw
  if (/^data:image\/(png|jpeg|jpg);base64,[a-z0-9+/=]+$/i.test(raw)) return raw
  throw new Error('Upload a valid PNG, JPG, or JPEG image.')
}
const safeTrackingUrl = (value: unknown) => {
  const raw = text(value, 600)
  if (!raw) return ''
  try {
    const parsed = new URL(raw)
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.toString() : null
  } catch {
    return null
  }
}
const normalizeStops = (value: unknown) => {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is Rec => !!item && typeof item === 'object')
    .slice(0, 20)
    .map((item) => ({
      name: text(item.name, 100),
      time: text(item.time, 20),
      afternoonTime: text(item.afternoonTime, 20),
    }))
    .filter((item) => item.name)
}
const fileUrl = (value: unknown) => typeof value === 'string' && /^\/api\/portal-files\?id=[0-9a-f-]{36}$/i.test(value)
const fileList = (value: unknown, max: number) =>
  Array.isArray(value)
    ? value
        .filter((item): item is Rec => !!item && typeof item === 'object' && fileUrl((item as Rec).url))
        .slice(0, max)
        .map((item) => ({ url: item.url as string, name: text(item.name, 120) || 'File' }))
    : []

type Scope = { role: string; loginId: string; displayName: string; schoolId: string; classId: string | null; locked: boolean }

async function resolveScope() {
  const current = await getPortalSession()
  const account = current?.account
  if (!account?.schoolId || account.mustChangePassword) return null
  const [school, row] = await Promise.all([
    getCachedSchoolById(account.schoolId),
    getCachedSchoolData(account.schoolId),
  ])
  if (school?.status !== 'approved') return null
  const data = (row?.data ?? {}) as Rec
  const teachers = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
  const students = Array.isArray(data.students) ? (data.students as Rec[]) : []
  let classId: string | null = null
  let locked = false
  if (account.role === 'teacher') {
    const teacherProfile = teachers.find((t) => t.id === account.loginId)
    classId = (teacherProfile?.assignedClassId as string) ?? null
    locked = Boolean(teacherProfile?.locked)
  }
  if (account.role === 'student') {
    const stuProfile = students.find((s) => s.adm === account.loginId || s.id === account.loginId)
    classId = (stuProfile?.classId as string) ?? null
    locked = Boolean(stuProfile?.locked)
  }
  if (account.role === 'accountant' || account.role === 'librarian') {
    const ex = extrasFrom(data.extras)
    const sp = ex.staffProfiles?.[account.loginId]
    classId = typeof sp?.assignedClassId === 'string' && sp.assignedClassId ? sp.assignedClassId : null
    locked = Boolean(sp?.locked)
  }
  const scope: Scope = { role: account.role, loginId: account.loginId, displayName: account.displayName, schoolId: account.schoolId, classId, locked }
  return { scope, data, students }
}

async function getPlatformCompanyName(): Promise<string> {
  try {
    const branding = await getCachedPlatformBranding()
    return text(branding.companyName, 80) || 'EduSphere'
  } catch {
    return 'EduSphere'
  }
}

function filterNotificationsForUser(notifications: Rec[], scope: Scope): Rec[] {
  const userKey = `${scope.role}:${scope.loginId}`
  return notifications.filter((n) => {
    if (!n || typeof n !== 'object') return false
    if (n.kind === 'chat') {
      if (n.channelType === 'dm') {
        if (n.targetRole !== scope.role || n.targetLoginId !== scope.loginId) return false
        if (scope.locked && n.senderRole !== 'principal') return false
        return true
      }
      if (n.channelType === 'class') {
        if (scope.locked) return false
        if (n.senderRole === scope.role && n.senderLoginId === scope.loginId) return false
        if (Array.isArray(n.seenBy) && n.seenBy.includes(userKey)) return false
        if (scope.role === 'principal') return true
        if (scope.role === 'student' || scope.role === 'teacher') {
          return Boolean(scope.classId && n.classId === scope.classId)
        }
        return false
      }
      return false
    }
    if (scope.role === 'principal') {
      return n.targetRole === 'principal'
    }
    if (scope.role === 'teacher') {
      if (scope.locked) return false
      return n.teacherId === scope.loginId || (n.targetRole === 'teacher' && (!n.classId || n.classId === scope.classId))
    }
    if (scope.role === 'student') {
      if (scope.locked) return false
      return n.studentAdm === scope.loginId
    }
    if (scope.role === 'accountant' || scope.role === 'librarian') {
      if (scope.locked) return false
      return n.targetRole === scope.role && (!n.targetLoginId || n.targetLoginId === scope.loginId)
    }
    return false
  })
}

async function handleGET() {
  const resolved = await resolveScope()
  if (!resolved) return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  const { scope } = resolved
  let data = resolved.data
  let students = resolved.students
  const rollover = rolloverCompletedClassSessions(data)
  if (rollover.changed) {
    data = rollover.data
    students = Array.isArray(data.students) ? (data.students as Rec[]) : students
    await db.transaction(async (tx) => {
      const [latest] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, scope.schoolId)).for('update')
      const latestData = (latest?.data ?? {}) as Rec
      const fresh = rolloverCompletedClassSessions(latestData)
      if (fresh.changed) {
        await tx
          .update(portalSchoolData)
          .set({ data: fresh.data, updatedAt: new Date() })
          .where(eq(portalSchoolData.schoolId, scope.schoolId))
      }
    })
  }
  const ex = extrasFrom(data.extras)
  ex.messages = pruneExpiredMessages(ex.messages)
  if (scope.role === 'principal') {
    const companyName = await getPlatformCompanyName()
    const synced = ensureMonthlySubscriptionAndReminder({ ...data, extras: ex }, companyName)
    ex.subscription = Array.isArray(synced.extras.subscription) ? (synced.extras.subscription as Rec[]) : ex.subscription
    ex.notifications = Array.isArray(synced.extras.notifications) ? (synced.extras.notifications as Rec[]) : ex.notifications
    if (synced.changed) {
      await db.transaction(async (tx) => {
        await tx.insert(portalSchoolData).values({ schoolId: scope.schoolId, data: {} }).onConflictDoNothing()
        const [latest] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, scope.schoolId)).for('update')
        const latestData = (latest?.data ?? {}) as Rec
        const latestEx = extrasFrom(latestData.extras)
        const fresh = ensureMonthlySubscriptionAndReminder({ ...latestData, extras: latestEx }, companyName)
        if (fresh.changed) {
          await tx
            .update(portalSchoolData)
            .set({ data: { ...latestData, extras: { ...latestEx, subscription: fresh.extras.subscription, notifications: fresh.extras.notifications } }, updatedAt: new Date() })
            .where(eq(portalSchoolData.schoolId, scope.schoolId))
        }
      })
    }
  }
  const classStudentIds = new Set(
    students.filter((s) => scope.classId && s.classId === scope.classId).map((s) => String(s.adm ?? s.id)),
  )
  const schoolClasses = Array.isArray(data.classes) ? data.classes as Rec[] : []
  const schoolTeachers = Array.isArray(data.teachers)
    ? (data.teachers as Rec[]).map((t) => ({
        id: text(t.id, 120),
        name: text(t.name, 140),
        subject: text(t.subject, 120),
        assignedClassId: text(t.assignedClassId, 120),
        locked: Boolean(t.locked),
      }))
    : []
  const isStaffMember = ['principal', 'teacher', 'accountant', 'librarian'].includes(scope.role)
  const accountRows = isStaffMember
    ? await getCachedSchoolActiveAccounts(scope.schoolId)
    : []
  const roleOrder: Record<string, number> = { principal: 0, accountant: 1, librarian: 2, teacher: 3 }
  const staffMap = new Map<string, Rec>()
  for (const row of accountRows) {
    if (!(row.role in roleOrder)) continue
    const tInfo = row.role === 'teacher' ? schoolTeachers.find((t) => t.id === row.loginId) : null
    staffMap.set(`${row.role}:${row.loginId}`, {
      id: text(row.loginId, 120),
      name: text(tInfo?.name || row.displayName, 140),
      role: row.role,
      subject: tInfo?.subject || '',
      assignedClassId: tInfo?.assignedClassId || '',
    })
  }
  for (const t of schoolTeachers) {
    if (!t.id || staffMap.has(`teacher:${t.id}`)) continue
    staffMap.set(`teacher:${t.id}`, {
      id: t.id,
      name: t.name,
      role: 'teacher',
      subject: t.subject,
      assignedClassId: t.assignedClassId,
    })
  }
  const staffDirectory = isStaffMember
    ? [...staffMap.values()].sort((a, b) => {
        const ra = roleOrder[String(a.role)] ?? 9
        const rb = roleOrder[String(b.role)] ?? 9
        if (ra !== rb) return ra - rb
        return String(a.name || '').localeCompare(String(b.name || ''))
      })
    : []
  const chatStudents = isStaffMember
    ? students.map((s) => ({
        adm: text(s.adm ?? s.id, 120),
        name: text(s.name, 140),
        classId: text(s.classId, 120),
        studentClass: text(s.studentClass, 120),
      }))
    : []
  const isOwnDm = (m: Rec) =>
    m.channelType === 'dm' &&
    ((m.senderLoginId === scope.loginId && m.senderRole === scope.role) ||
      (m.targetLoginId === scope.loginId && m.targetRole === scope.role))
  const isClassMsg = (m: Rec) => !m.channelType || m.channelType === 'class'

  const visibleNotifications = filterNotificationsForUser(ex.notifications, scope)
  const schoolSfSummary = sanitizeSecureFolder(ex.secureFolder)
  const schoolPaymentInfo: Rec = {
    onlinePaymentsEnabled: Boolean(schoolSfSummary.onlinePaymentsEnabled),
    upiId: text(schoolSfSummary.upiId, 120),
    paymentQrUrl: text(schoolSfSummary.paymentQrUrl, 300),
    schoolPhone: text(schoolSfSummary.schoolPhone, 30),
  }
  let out: Extras & { schoolPaymentInfo?: Rec; adminPaymentInfo?: Rec }
  if (scope.role === 'principal') {
    const pData = await getCachedPlatformRawData()
    const pBrand = (pData.branding && typeof pData.branding === 'object' ? (pData.branding as Rec) : {}) as Rec
    const pSf = (pData.secureFolder && typeof pData.secureFolder === 'object' ? (pData.secureFolder as Rec) : {}) as Rec
    const adminPaymentInfo: Rec = {
      companyName: text(pBrand.companyName, 80) || 'EduSphere',
      upiId: text(pSf.upiId, 120),
      paymentQrUrl: typeof pSf.paymentQrUrl === 'string' && fileUrl(pSf.paymentQrUrl) ? pSf.paymentQrUrl : '',
      mobile: text(pSf.mobile, 30),
    }
    const safeEx = { ...ex }
    delete safeEx.secureFolder
    delete safeEx.readNoticeIds
    delete safeEx.quickAccessLayouts
    out = {
      ...safeEx,
      classes: schoolClasses,
      teachers: schoolTeachers,
      staffDirectory,
      chatStudents,
      notifications: visibleNotifications,
      messages: ex.messages.filter((m) => isClassMsg(m) || isOwnDm(m)),
      staffProfiles: ex.staffProfiles || {},
      principalProfile: ex.principalProfile || {},
      schoolLocation: ex.schoolLocation || null,
      staffAttendance: ex.staffAttendance || {},
      resultTemplates: ex.resultTemplates || [],
      activeResultTemplateId: ex.activeResultTemplateId || 'default',
      homeworkSubmissions: ex.homeworkSubmissions || [],
      archivedNotes: ex.archivedNotes || [],
      sessionPromotions: ex.sessionPromotions || [],
      secureFolderSummary: schoolSfSummary,
      schoolPaymentInfo,
      adminPaymentInfo,
    }
  } else if (scope.role === 'teacher') {
    const isPrincipalDm = (m: Rec) => m.channelType === 'dm' && isOwnDm(m) && (m.senderRole === 'principal' || m.targetRole === 'principal')
    const rawTeachers = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
    const myTeacherProfile = rawTeachers.find((t) => t.id === scope.loginId)
    const teacherCreatedAt = typeof myTeacherProfile?.createdAt === 'string' ? myTeacherProfile.createdAt : ''
    const visibleTeacherTests = scope.locked
      ? []
      : ex.onlineTests.filter((t) => {
          if (t.teacherId === scope.loginId) return true
          if (teacherCreatedAt) {
            const tCreated = typeof t.createdAt === 'string' ? t.createdAt : ''
            return Boolean(scope.classId && t.classId === scope.classId && tCreated && tCreated >= teacherCreatedAt)
          }
          return !scope.classId || t.classId === scope.classId
        })
    const visibleTeacherTestIds = new Set(visibleTeacherTests.map((t) => String(t.id || '')))
    const visibleTeacherMcq = scope.locked
      ? []
      : ex.mcqBank.filter((q) => {
          if (q.teacherId === scope.loginId) return true
          if (teacherCreatedAt) {
            const qCreated = typeof q.createdAt === 'string' ? q.createdAt : ''
            return Boolean(scope.classId && q.classId === scope.classId && qCreated && qCreated >= teacherCreatedAt)
          }
          return !scope.classId || q.classId === scope.classId
        })
    const myStaffAtt = ex.staffAttendance?.[scope.loginId] ? { [scope.loginId]: ex.staffAttendance[scope.loginId] } : {}
    out = {
      exams: scope.locked ? [] : ex.exams,
      results: scope.locked ? [] : ex.results,
      classwork: scope.locked ? [] : ex.classwork,
      duties: scope.locked ? [] : ex.duties.filter((d) => {
        if (d.teacherId === scope.loginId) return true
        if (teacherCreatedAt) {
          const dCreated = typeof d.createdAt === 'string' ? d.createdAt : ''
          return Boolean(!d.teacherId && d.classId === scope.classId && dCreated && dCreated >= teacherCreatedAt)
        }
        return !d.teacherId && d.classId === scope.classId
      }),
      onlineTests: visibleTeacherTests,
      mcqBank: visibleTeacherMcq,
      onlineTestSubmissions: scope.locked ? [] : ex.onlineTestSubmissions.filter((s) => visibleTeacherTestIds.has(String(s.testId || ''))),
      homeworkDone: {},
      events: scope.locked ? [] : ex.events,
      teachers: scope.locked ? [] : schoolTeachers,
      staffDirectory: scope.locked ? staffDirectory.filter((person) => person.role === 'principal') : staffDirectory,
      chatStudents: scope.locked ? [] : chatStudents,
      classes: scope.locked ? [] : schoolClasses,
      drivers: scope.locked ? [] : ex.drivers.map((driver) => ({
        id: driver.id,
        vanName: driver.vanName || driver.vehicle || driver.name,
        name: driver.name,
        phone: driver.phone || '',
        vehicle: driver.vehicle,
        routeName: driver.routeName || '',
        stops: Array.isArray(driver.stops) ? driver.stops : [],
        trackingUrl: driver.trackingUrl || '',
      })),
      leaves: scope.locked ? [] : ex.leaves.filter((l) => l.classId === scope.classId),
      profileRequests: scope.locked ? [] : ex.profileRequests.filter((r) => r.classId === scope.classId),
      transport: scope.locked ? {} : Object.fromEntries(Object.entries(ex.transport).filter(([adm]) => classStudentIds.has(adm))),
      elibrary: scope.locked ? [] : ex.elibrary,
      notifications: visibleNotifications,
      messages: scope.locked ? ex.messages.filter(isPrincipalDm) : ex.messages.filter((m) => isClassMsg(m) || isOwnDm(m)),
      genders: { [scope.loginId]: ex.genders[scope.loginId] ?? '' },
      attendanceSubmissions: scope.locked ? [] : ex.attendanceSubmissions.filter((item) => item.classId === scope.classId),
      subscription: [],
      urgentAnnouncement: ex.urgentAnnouncement || null,
      schoolLocation: scope.locked ? null : (ex.schoolLocation || null),
      staffAttendance: scope.locked ? {} : myStaffAtt,
      activeResultTemplateId: ex.activeResultTemplateId || 'default',
      homeworkSubmissions: scope.locked ? [] : (ex.homeworkSubmissions || []),
      archivedNotes: scope.locked ? [] : (ex.archivedNotes || []),
      sessionPromotions: scope.locked ? [] : (ex.sessionPromotions || []),
      teacherLocked: scope.locked,
      profileLocked: scope.locked,
    }
  } else if (scope.role === 'accountant') {
    const isPrincipalDm = (m: Rec) => m.channelType === 'dm' && isOwnDm(m) && (m.senderRole === 'principal' || m.targetRole === 'principal')
    out = {
      ...emptyExtras(),
      duties: scope.locked ? [] : ex.duties,
      events: scope.locked ? [] : ex.events,
      teachers: scope.locked ? [] : schoolTeachers,
      staffDirectory: scope.locked ? staffDirectory.filter((person) => person.role === 'principal') : staffDirectory,
      chatStudents: scope.locked ? [] : chatStudents,
      classes: scope.locked ? [] : schoolClasses.map((item) => ({ id: text(item.id, 120), name: text(item.name, 120), section: text(item.section, 80), classIncharge: text(item.classIncharge, 140), room: text(item.room, 80) })),
      drivers: scope.locked ? [] : ex.drivers,
      transport: scope.locked ? {} : ex.transport,
      notifications: visibleNotifications,
      messages: scope.locked ? ex.messages.filter(isPrincipalDm) : ex.messages.filter((m) => isOwnDm(m)),
      urgentAnnouncement: ex.urgentAnnouncement || null,
      staffProfiles: ex.staffProfiles?.[scope.loginId] ? { [scope.loginId]: ex.staffProfiles[scope.loginId] } : {},
      genders: { [scope.loginId]: ex.genders[scope.loginId] ?? '' },
      schoolLocation: scope.locked ? null : (ex.schoolLocation || null),
      staffAttendance: scope.locked ? {} : (ex.staffAttendance || {}),
      resultTemplates: scope.locked ? [] : (ex.resultTemplates || []),
      activeResultTemplateId: ex.activeResultTemplateId || 'default',
      homeworkSubmissions: scope.locked ? [] : (ex.homeworkSubmissions || []),
      archivedNotes: scope.locked ? [] : (ex.archivedNotes || []),
      sessionPromotions: scope.locked ? [] : (ex.sessionPromotions || []),
      secureFolderSummary: scope.locked ? undefined : sanitizeSecureFolder(ex.secureFolder),
      staffLocked: scope.locked,
      profileLocked: scope.locked,
    }
  } else if (scope.role === 'student') {
    const isPrincipalDm = (m: Rec) => m.channelType === 'dm' && isOwnDm(m) && (m.senderRole === 'principal' || m.targetRole === 'principal')
    const publishedResults = scope.locked ? [] : ex.results.filter((result) => result.studentAdm === scope.loginId && result.published === true)
    const visibleExamIds = new Set(publishedResults.map((result) => result.examId))
    const myTransport = scope.locked ? null : ex.transport[scope.loginId]
    const matchedDriver = myTransport?.driverId ? ex.drivers.find((d) => d.id === myTransport.driverId) : null
    const principalRows = await db
      .select({ loginId: portalAccounts.loginId, displayName: portalAccounts.displayName, role: portalAccounts.role })
      .from(portalAccounts)
      .where(and(eq(portalAccounts.schoolId, scope.schoolId), eq(portalAccounts.role, 'principal'), eq(portalAccounts.active, true)))
    const schoolPrincipal = principalRows[0]
      ? { id: text(principalRows[0].loginId, 120), name: text(principalRows[0].displayName, 140), role: 'principal' }
      : null
    const myStudentProfile = students.find((s) => s.adm === scope.loginId || s.id === scope.loginId)
    const studentCreatedAt = typeof myStudentProfile?.createdAt === 'string' ? myStudentProfile.createdAt : ''
    const mySubmissions = scope.locked ? [] : ex.onlineTestSubmissions.filter((s) => s.studentAdm === scope.loginId)
    const submittedTestIds = new Set(mySubmissions.map((s) => String(s.testId || '')))
    const studentOnlineTests = scope.locked
      ? []
      : ex.onlineTests
          .filter((t) => {
            if (t.classId !== scope.classId) return false
            if (studentCreatedAt) {
              const tCreated = typeof t.createdAt === 'string' ? t.createdAt : ''
              if (!tCreated || tCreated < studentCreatedAt) return false
            }
            return true
          })
          .map((t) => {
            const testId = String(t.id || '')
            const qs = Array.isArray(t.questions) ? (t.questions as Rec[]) : []
            if (!qs.length || submittedTestIds.has(testId)) return t
            return {
              ...t,
              questions: qs.map((q) => ({
                id: q.id,
                kind: q.kind || 'mcq',
                question: q.question,
                options: Array.isArray(q.options) ? q.options : [],
                marks: q.marks,
              })),
            }
          })
    const myHomeworkDone =
      !scope.locked && ex.homeworkDone && typeof ex.homeworkDone[scope.loginId] === 'object' && !Array.isArray(ex.homeworkDone[scope.loginId])
        ? (ex.homeworkDone[scope.loginId] as Rec)
        : {}
    out = {
      exams: scope.locked ? [] : ex.exams.filter((exam) => visibleExamIds.has(exam.id)),
      results: publishedResults,
      classwork: scope.locked ? [] : ex.classwork.filter((c) => c.classId === scope.classId),
      duties: [],
      onlineTests: studentOnlineTests,
      mcqBank: [],
      onlineTestSubmissions: mySubmissions,
      homeworkDone: myHomeworkDone,
      events: scope.locked ? [] : ex.events,
      teachers: scope.locked ? [] : schoolTeachers,
      schoolPrincipal,
      leaves: scope.locked ? [] : ex.leaves.filter((l) => l.studentAdm === scope.loginId),
      profileRequests: scope.locked ? [] : ex.profileRequests.filter((r) => r.studentAdm === scope.loginId),
      transport: myTransport ? { [scope.loginId]: myTransport } : {},
      drivers: matchedDriver ? [matchedDriver] : [],
      classes: scope.locked
        ? []
        : schoolClasses
            .filter((item) => item.id === scope.classId)
            .map((item) => ({ id: text(item.id, 120), name: text(item.name, 120), section: text(item.section, 80), classIncharge: text(item.classIncharge, 140) })),
      elibrary: scope.locked ? [] : ex.elibrary,
      notifications: visibleNotifications,
      messages: scope.locked ? ex.messages.filter(isPrincipalDm) : ex.messages.filter((m) => (isClassMsg(m) && m.classId === scope.classId) || isOwnDm(m)),
      genders: { [scope.loginId]: ex.genders[scope.loginId] ?? '' },
      attendanceSubmissions: [],
      subscription: [],
      urgentAnnouncement: ex.urgentAnnouncement || null,
      schoolPaymentInfo: scope.locked ? undefined : schoolPaymentInfo,
      resultTemplates: scope.locked ? [] : (ex.resultTemplates || []).filter((tpl) => tpl.id === ex.activeResultTemplateId),
      activeResultTemplateId: ex.activeResultTemplateId || 'default',
      homeworkSubmissions: scope.locked ? [] : (ex.homeworkSubmissions || []).filter((sub) => sub.studentAdm === scope.loginId),
      archivedNotes: scope.locked ? [] : (ex.archivedNotes || []),
      sessionPromotions: scope.locked ? [] : (ex.sessionPromotions || []),
      studentLocked: scope.locked,
      profileLocked: scope.locked,
    }
  } else {
    const isPrincipalDm = (m: Rec) => m.channelType === 'dm' && isOwnDm(m) && (m.senderRole === 'principal' || m.targetRole === 'principal')
    const myStaffAtt = ex.staffAttendance?.[scope.loginId] ? { [scope.loginId]: ex.staffAttendance[scope.loginId] } : {}
    out = {
      ...emptyExtras(),
      events: scope.locked ? [] : ex.events,
      elibrary: scope.locked ? [] : ex.elibrary,
      teachers: scope.locked ? [] : schoolTeachers,
      staffDirectory: scope.locked ? staffDirectory.filter((person) => person.role === 'principal') : staffDirectory,
      chatStudents: scope.locked ? [] : chatStudents,
      classes: scope.locked ? [] : schoolClasses.map((item) => ({ id: text(item.id, 120), name: text(item.name, 120), section: text(item.section, 80), classIncharge: text(item.classIncharge, 140), room: text(item.room, 80) })),
      notifications: visibleNotifications,
      messages: scope.locked ? ex.messages.filter(isPrincipalDm) : ex.messages.filter((m) => isOwnDm(m)),
      staffProfiles: ex.staffProfiles?.[scope.loginId] ? { [scope.loginId]: ex.staffProfiles[scope.loginId] } : {},
      genders: { [scope.loginId]: ex.genders[scope.loginId] ?? '' },
      schoolLocation: scope.locked ? null : (ex.schoolLocation || null),
      staffAttendance: scope.locked ? {} : myStaffAtt,
      urgentAnnouncement: ex.urgentAnnouncement || null,
      staffLocked: scope.locked,
      profileLocked: scope.locked,
    }
  }
  const myReadNoticeIds = Array.isArray(ex.readNoticeIds?.[scope.loginId])
    ? (ex.readNoticeIds![scope.loginId] as string[]).filter((v) => typeof v === 'string').slice(0, 500)
    : []
  const ownQuickAccessKey = `${scope.role}:${scope.loginId}`
  const ownLayouts = ex.quickAccessLayouts && typeof ex.quickAccessLayouts === 'object' && !Array.isArray(ex.quickAccessLayouts)
    ? ex.quickAccessLayouts[ownQuickAccessKey]
    : undefined
  const myQuickAccess = ownLayouts && typeof ownLayouts === 'object' && !Array.isArray(ownLayouts) ? ownLayouts : {}
  delete out.secureFolder
  delete out.readNoticeIds
  delete out.pendingPayments
  delete out.pendingSubscriptionOrders
  delete out.quickAccessLayouts
  // Student profiles saved by the principal can carry a gender too; expose it for own-session fallback.
  return NextResponse.json({ ...out, myReadNoticeIds, myQuickAccess, me: { loginId: scope.loginId, role: scope.role } }, { headers: { 'Cache-Control': 'no-store' } })
}

async function handlePOST(request: Request) {
  const resolved = await resolveScope()
  if (!resolved) return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  const { scope } = resolved
  let body: Rec
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  const action = text(body.action)
  const { role, schoolId } = scope
  const isLockedAllowed =
    (action === 'send-dm-message' && text(body.targetRole, 40) === 'principal') ||
    action === 'clear-chat-notifications'
  if (role !== 'principal' && scope.locked && !isLockedAllowed) {
    return NextResponse.json({ error: 'Your profile is locked by the Principal. Only Console chat with the Principal works.' }, { status: 403 })
  }

  const responseExtra: Rec = {}
  try {
    await db.transaction(async (tx) => {
      const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, schoolId)).for('update')
      let data: Rec
      if (row) {
        data = row.data as Rec
      } else {
        await tx.insert(portalSchoolData).values({ schoolId, data: {} }).onConflictDoNothing()
        data = {}
      }
      const ex = extrasFrom(data.extras)
      ex.messages = pruneExpiredMessages(ex.messages)
      const teachersList = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
      const students = Array.isArray(data.students) ? (data.students as Rec[]) : []
      const studentProfile = (adm: string) => students.find((s) => s.adm === adm || s.id === adm)
      if (role === 'teacher') {
        const ownTeacher = teachersList.find((t) => t.id === scope.loginId)
        if (ownTeacher?.locked && !isLockedAllowed) {
          throw new Error('Your profile is locked by the Principal. Only Console chat with the Principal works.')
        }
      } else if (role === 'student') {
        const ownStu = studentProfile(scope.loginId)
        if (ownStu?.locked && !isLockedAllowed) {
          throw new Error('Your profile is locked by the Principal. Only Console chat with the Principal works.')
        }
      } else if (role === 'accountant' || role === 'librarian') {
        if (ex.staffProfiles?.[scope.loginId]?.locked && !isLockedAllowed) {
          throw new Error('Your profile is locked by the Principal. Only Console chat with the Principal works.')
        }
      }
      const now = new Date().toISOString()

      if (action === 'create-exam' && (role === 'teacher' || role === 'principal')) {
        const classId = text(body.classId, 120) || scope.classId
        const classes = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const subjects = Array.isArray(body.subjects) ? (body.subjects as Rec[]) : []
        const title = text(body.title, 80)
        const date = text(body.date)
        if (!classId || !classes.some((item) => item.id === classId)) throw new Error('Choose a valid class for this exam.')
        if (!title || !validDate(date) || subjects.length < 1 || subjects.length > 40) throw new Error('Enter an exam title, date and at least one subject.')
        const normalizedSubjects = subjects.map((subject) => ({
          code: text(subject.code, 40),
          name: text(subject.name, 100),
          max: Number(subject.max),
        }))
        if (normalizedSubjects.some((subject) => !subject.code || !subject.name || !Number.isSafeInteger(subject.max) || subject.max < 1 || subject.max > 1000)) throw new Error('Exam subject details are invalid.')
        if (ex.exams.some((exam) => exam.classId === classId && String(exam.title).toLowerCase() === title.toLowerCase())) throw new Error('An exam with this title already exists for the class.')
        const examId = randomUUID()
        ex.exams.unshift({ id: examId, classId, title, type: text(body.type, 40) || title, date, subjects: normalizedSubjects, createdBy: scope.loginId, createdAt: now })
        if (ex.exams.length > 1000) ex.exams.length = 1000
      } else if (action === 'add-exam-subject' && (role === 'teacher' || role === 'principal')) {
        const examId = text(body.examId, 120)
        const exam = ex.exams.find((item) => item.id === examId)
        if (!exam) throw new Error('Exam not found.')
        const name = text(body.name, 100)
        const max = Number(body.max)
        if (!name || !Number.isSafeInteger(max) || max < 1 || max > 1000) throw new Error('Enter a valid subject name and maximum marks (1-1000).')
        const existingSubjects = Array.isArray(exam.subjects) ? (exam.subjects as Rec[]) : []
        if (existingSubjects.length >= 40) throw new Error('Maximum 40 subjects allowed per exam.')
        const rawCode = text(body.code, 40) || name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 20) || `SUB_${existingSubjects.length + 1}`
        if (existingSubjects.some((s) => String(s.name || '').toLowerCase() === name.toLowerCase() || String(s.code || '').toLowerCase() === rawCode.toLowerCase())) {
          throw new Error('This subject already exists in the exam.')
        }
        const added = { code: rawCode, name, max, addedBy: scope.loginId, extra: true }
        exam.subjects = [...existingSubjects, added]
        responseExtra.subject = added
      } else if (action === 'save-exam-results' && (role === 'teacher' || role === 'principal')) {
        const examId = text(body.examId, 120)
        const exam = ex.exams.find((item) => item.id === examId)
        const submitted = Array.isArray(body.results) ? (body.results as Rec[]) : []
        if (!exam || submitted.length < 1 || submitted.length > 500) throw new Error('Choose a valid exam and class.')
        const examSubjects = Array.isArray(exam.subjects) ? (exam.subjects as Rec[]) : []
        const subjectMap = new Map(examSubjects.map((s) => [String(s.code), s]))
        for (const record of submitted) {
          const studentAdm = text(record.studentAdm, 120)
          const student = studentProfile(studentAdm)
          const marks = Array.isArray(record.subjects) ? (record.subjects as Rec[]) : []
          if (!student || student.classId !== exam.classId) throw new Error('A student does not belong to this exam class.')
          const previous = ex.results.find((result) => result.examId === examId && result.studentAdm === studentAdm)
          const prevMarksMap = new Map<string, Rec>(
            (Array.isArray(previous?.subjects) ? (previous!.subjects as Rec[]) : []).map((m) => [String(m.code), m]),
          )
          for (const mark of marks) {
            const code = text(mark.code, 40)
            const subject = subjectMap.get(code)
            if (!subject) continue
            if (mark.obtained === '' || mark.obtained === null || mark.obtained === undefined) continue
            const obtained = Number(mark.obtained)
            if (!Number.isFinite(obtained) || obtained < 0 || obtained > Number(subject.max)) {
              throw new Error(`Enter valid marks (0-${Number(subject.max)}) for ${text(subject.name, 100)}.`)
            }
            prevMarksMap.set(code, { code: subject.code, name: subject.name, max: subject.max, obtained: Math.round(obtained * 100) / 100 })
          }
          const mergedMarks = examSubjects
            .map((subject) => prevMarksMap.get(String(subject.code)))
            .filter((item): item is Rec => Boolean(item))
          if (!mergedMarks.length) continue
          const remarks = record.remarks === undefined || record.remarks === null
            ? text(previous?.remarks, 600)
            : text(record.remarks, 600)
          const next = { id: previous?.id || randomUUID(), examId, classId: exam.classId, studentAdm, studentName: text(student.name, 120), subjects: mergedMarks, remarks, published: true, updatedAt: now }
          if (previous) Object.assign(previous, next)
          else ex.results.push(next)
        }
        exam.published = true
        if (ex.results.length > 10000) ex.results.splice(0, ex.results.length - 10000)
      } else if (action === 'delete-exam' && (role === 'teacher' || role === 'principal')) {
        const examId = text(body.examId, 120)
        const exam = ex.exams.find((item) => item.id === examId)
        if (!exam) throw new Error('Exam not found.')
        ex.exams = ex.exams.filter((item) => item.id !== examId)
        ex.results = ex.results.filter((item) => item.examId !== examId)
      } else if (action === 'delete-exam-result' && (role === 'teacher' || role === 'principal')) {
        const examId = text(body.examId, 120)
        const studentAdm = text(body.studentAdm, 120)
        const exam = ex.exams.find((item) => item.id === examId)
        if (!exam || !studentAdm) throw new Error('Result not found.')
        const before = ex.results.length
        ex.results = ex.results.filter((item) => !(item.examId === examId && item.studentAdm === studentAdm))
        if (ex.results.length === before) throw new Error('No saved result found for this student.')
      } else if (action === 'send-class-message' && (role === 'teacher' || role === 'principal' || role === 'student')) {
        const classId = role === 'student' ? scope.classId : (text(body.classId, 120) || scope.classId)
        const messageText = text(body.text, 1200)
        const photoUrl = ['teacher', 'principal'].includes(role) && body.photoUrl ? validPhotoUrl(body.photoUrl) : ''
        const classes = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const classObj = classes.find((item) => item.id === classId)
        if (!classId || !classObj) throw new Error('Choose a valid class.')
        if (role === 'student' && body.classId && text(body.classId, 120) !== scope.classId) throw new Error('Students can only message their own class group.')
        if (!messageText && !photoUrl) throw new Error('Write a message before sending.')
        ex.messages.push({
          id: randomUUID(),
          channelType: 'class',
          classId,
          senderLoginId: scope.loginId,
          senderRole: role,
          senderName: scope.displayName,
          text: messageText,
          ...(photoUrl ? { photoUrl } : {}),
          createdAt: now,
        })
        if (ex.messages.length > 5000) ex.messages.splice(0, ex.messages.length - 5000)
        const classLabel = [text(classObj.name, 80), text(classObj.section, 40)].filter(Boolean).join(' ') || 'Class Chat'
        const threadKey = `class:${classId}`
        ex.notifications = ex.notifications.filter(
          (n) => !(n.kind === 'chat' && n.channelType === 'class' && n.threadKey === threadKey),
        )
        ex.notifications.unshift({
          id: randomUUID(),
          kind: 'chat',
          channelType: 'class',
          classId,
          threadKey,
          senderRole: role,
          senderLoginId: scope.loginId,
          senderName: scope.displayName,
          seenBy: [`${role}:${scope.loginId}`],
          title: `New message in ${classLabel}`,
          body: `${scope.displayName}: ${messageText ? messageText.slice(0, 120) : 'Photo'}`,
          date: now.slice(0, 10),
          createdAt: now,
          read: false,
        })
        if (ex.notifications.length > 3000) ex.notifications.length = 3000
      } else if (action === 'send-dm-message' && ['student', 'teacher', 'principal', 'accountant', 'librarian'].includes(role)) {
        const targetRole = text(body.targetRole, 40)
        const targetLoginId = text(body.targetLoginId, 120)
        const messageText = text(body.text, 1200)
        if (!messageText) throw new Error('Write a message before sending.')
        if (!['student', 'teacher', 'principal', 'accountant', 'librarian'].includes(targetRole) || !targetLoginId) {
          throw new Error('Choose a valid recipient.')
        }
        if (targetRole === role && targetLoginId === scope.loginId) {
          throw new Error('You cannot send a direct message to yourself.')
        }
        if (role === 'student' && !['teacher', 'principal'].includes(targetRole)) {
          throw new Error('Students can send direct messages only to teachers and the Principal.')
        }
        let targetName = ''
        if (targetRole === 'student') {
          const stu = studentProfile(targetLoginId)
          if (!stu) throw new Error('Student not found.')
          targetName = text(stu.name, 140) || targetLoginId
        } else if (targetRole === 'teacher') {
          const teachers = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
          const tea = teachers.find((item) => item.id === targetLoginId)
          if (tea) {
            targetName = text(tea.name, 140) || targetLoginId
          } else {
            const [acct] = await tx
              .select({ displayName: portalAccounts.displayName })
              .from(portalAccounts)
              .where(and(eq(portalAccounts.schoolId, schoolId), eq(portalAccounts.loginId, targetLoginId), eq(portalAccounts.role, 'teacher'), eq(portalAccounts.active, true)))
              .limit(1)
            if (!acct) throw new Error('Teacher not found.')
            targetName = text(acct.displayName, 140) || targetLoginId
          }
        } else {
          const [acct] = await tx
            .select({ displayName: portalAccounts.displayName })
            .from(portalAccounts)
            .where(and(eq(portalAccounts.schoolId, schoolId), eq(portalAccounts.loginId, targetLoginId), eq(portalAccounts.role, targetRole), eq(portalAccounts.active, true)))
            .limit(1)
          if (!acct) throw new Error('Staff recipient not found.')
          targetName = text(acct.displayName, 140) || targetLoginId
        }
        const sideA = `${role}:${scope.loginId}`
        const sideB = `${targetRole}:${targetLoginId}`
        const threadKey = sideA <= sideB ? `dm:${sideA}|${sideB}` : `dm:${sideB}|${sideA}`
        ex.messages.push({
          id: randomUUID(),
          channelType: 'dm',
          threadKey,
          senderLoginId: scope.loginId,
          senderRole: role,
          senderName: scope.displayName,
          targetLoginId,
          targetRole,
          targetName,
          text: messageText,
          createdAt: now,
        })
        if (ex.messages.length > 5000) ex.messages.splice(0, ex.messages.length - 5000)
        ex.notifications = ex.notifications.filter(
          (n) =>
            !(
              n.kind === 'chat' &&
              n.channelType === 'dm' &&
              n.threadKey === threadKey &&
              n.targetRole === targetRole &&
              n.targetLoginId === targetLoginId
            ),
        )
        ex.notifications.unshift({
          id: randomUUID(),
          kind: 'chat',
          channelType: 'dm',
          threadKey,
          targetRole,
          targetLoginId,
          senderRole: role,
          senderLoginId: scope.loginId,
          senderName: scope.displayName,
          title: `New message from ${scope.displayName}`,
          body: messageText.slice(0, 140),
          date: now.slice(0, 10),
          createdAt: now,
          read: false,
        })
        if (ex.notifications.length > 3000) ex.notifications.length = 3000
      } else if (action === 'clear-chat-notifications' && ['student', 'teacher', 'principal', 'accountant', 'librarian'].includes(role)) {
        const rawThreadKey = text(body.threadKey, 200)
        const classId = text(body.classId, 120)
        const targetRole = text(body.targetRole, 40)
        const targetLoginId = text(body.targetLoginId, 120)
        let threadKey = rawThreadKey
        if (!threadKey && classId) threadKey = `class:${classId}`
        if (!threadKey && targetRole && targetLoginId) {
          const sideA = `${role}:${scope.loginId}`
          const sideB = `${targetRole}:${targetLoginId}`
          threadKey = sideA <= sideB ? `dm:${sideA}|${sideB}` : `dm:${sideB}|${sideA}`
        }
        const userKey = `${role}:${scope.loginId}`
        if (threadKey.startsWith('class:')) {
          ex.notifications.forEach((n) => {
            if (n.kind === 'chat' && n.channelType === 'class' && n.threadKey === threadKey) {
              const seen = Array.isArray(n.seenBy) ? [...(n.seenBy as string[])] : []
              if (!seen.includes(userKey)) seen.push(userKey)
              n.seenBy = seen.slice(-500)
            }
          })
        } else {
          ex.notifications = ex.notifications.filter((n) => {
            if (n.kind !== 'chat' || n.channelType !== 'dm') return true
            if (n.targetRole !== role || n.targetLoginId !== scope.loginId) return true
            if (threadKey && n.threadKey !== threadKey) return true
            return false
          })
        }
      } else if (action === 'submit-attendance' && role === 'teacher') {
        const date = text(body.date)
        const subjectCode = text(body.subjectCode, 40)
        const entries = Array.isArray(body.entries) ? body.entries as Rec[] : []
        const classId = scope.classId
        const classes = Array.isArray(data.classes) ? data.classes as Rec[] : []
        const roster = students.filter((student) => student.classId === classId)
        const istToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
        const utcToday = new Date().toISOString().slice(0, 10)
        const parsedMs = validDate(date) ? Date.parse(`${date}T12:00:00.000Z`) : Number.NaN
        const isCurrentDate = date === istToday || date === utcToday || (!Number.isNaN(parsedMs) && Math.abs(Date.now() - parsedMs) <= 36 * 3600 * 1000)
        if (!classId || !isCurrentDate || !validDate(date) || subjectCode !== 'DAILY' || !classes.some((item) => item.id === classId) || !entries.length || entries.length !== roster.length) throw new Error('Submit today’s complete class attendance only.')
        if (ex.attendanceSubmissions.some((item) => item.classId === classId && item.date === date && item.subjectCode === subjectCode)) throw new Error('Attendance for this subject and date was already submitted and is locked.')
        const normalized = entries.map((entry) => ({ adm: text(entry.adm, 120), status: text(entry.status) }))
        if (normalized.some((entry) => !['present', 'absent'].includes(entry.status) || !roster.some((student) => String(student.adm ?? student.id) === entry.adm)) || new Set(normalized.map((entry) => entry.adm)).size !== roster.length) throw new Error('Every student must have exactly one valid attendance mark.')
        for (const entry of normalized) {
          const student = roster.find((item) => String(item.adm ?? item.id) === entry.adm)!
          const attendance = student.subjectAttendance && typeof student.subjectAttendance === 'object' ? student.subjectAttendance as Rec : {}
          const subject = attendance[subjectCode] && typeof attendance[subjectCode] === 'object' ? attendance[subjectCode] as Rec : {}
          subject[date] = entry.status
          attendance[subjectCode] = subject
          student.subjectAttendance = attendance
          if (entry.status === 'absent') {
            const studentAdm = String(student.adm ?? student.id)
            ex.notifications = ex.notifications.filter((n) => !(n.studentAdm === studentAdm && n.title === 'Attendance Alert'))
            ex.notifications.unshift({
              id: randomUUID(),
              studentAdm,
              title: 'Attendance Alert',
              body: `You are marked absent for ${date}`,
              date,
              actionView: 'attendance',
              actionLabel: 'View Attendance',
              read: false,
              createdAt: now,
            })
          }
        }
        if (ex.notifications.length > 3000) ex.notifications.length = 3000
        ex.attendanceSubmissions.unshift({ id: randomUUID(), classId, date, subjectCode, submittedBy: scope.loginId, submittedAt: now, count: normalized.length })
      } else if (action === 'add-classwork' && (role === 'teacher' || role === 'principal')) {
        const date = text(body.date)
        const subject = text(body.subject, 80)
        const note = text(body.text, 4000)
        const classId = text(body.classId, 120)
        const classes = Array.isArray(data.classes) ? data.classes as Rec[] : []
        const photos = fileList(body.photos, 8)
        const pdfs = fileList(body.pdfs, 4)
        if (!classId || !classes.some((item) => item.id === classId) || !validDate(date)) throw new Error('Choose a valid date and class.')
        if (!note && !photos.length && !pdfs.length) throw new Error('Add some text, a photo or a PDF.')
        ex.classwork.unshift({ id: randomUUID(), classId, date, subject, text: note, photos, pdfs, teacherId: scope.loginId, teacherName: scope.displayName, createdAt: now })
        if (ex.classwork.length > 3000) ex.classwork.length = 3000
      } else if (action === 'delete-classwork' && (role === 'teacher' || role === 'principal')) {
        const item = ex.classwork.find((c) => c.id === body.id)
        if (!item || (role === 'teacher' && item.teacherId !== scope.loginId)) throw new Error('Work entry not found.')
        ex.classwork = ex.classwork.filter((c) => c.id !== item.id)
      } else if (action === 'add-teacher-duty' && (role === 'principal' || role === 'accountant')) {
        const teacherId = text(body.teacherId, 120)
        const teachers = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
        const teacher = teachers.find((item) => item.id === teacherId)
        const title = text(body.title, 140)
        const rawScheduleType = text(body.scheduleType, 20)
        const scheduleType = rawScheduleType === 'day' || rawScheduleType === 'week' ? rawScheduleType : 'date'
        const date = text(body.date, 20)
        const startTime = text(body.startTime, 20)
        const endTime = text(body.endTime, 20)
        const place = text(body.place ?? body.venue ?? body.location, 140)
        const classId = text(body.classId, 120)
        const notes = text(body.notes, 1000)
        const classes = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        let days: string[] = []
        if (scheduleType === 'week') {
          days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        } else if (scheduleType === 'day') {
          const rawDays = Array.isArray(body.days) ? body.days : (body.day ? [body.day] : [])
          days = [...new Set(rawDays.map((d) => text(d, 20)).filter((d) => VALID_DAYS.includes(d)))]
        } else if (validDate(date)) {
          const dayIdx = new Date(`${date}T12:00:00Z`).getUTCDay()
          days = [['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayIdx]]
        }
        if (!teacher) throw new Error('Choose a valid teacher.')
        if (!title) throw new Error('Enter a duty title.')
        if (scheduleType === 'date' && !validDate(date)) throw new Error('Enter a valid duty date.')
        if (scheduleType === 'day' && !days.length) throw new Error('Select at least one weekday for the duty schedule.')
        if (startTime && endTime && endTime <= startTime) throw new Error('End time must be after start time.')
        if (classId && !classes.some((item) => item.id === classId)) throw new Error('Choose a valid class.')
        ex.duties.unshift({
          id: randomUUID(),
          teacherId: text(teacher.id, 120),
          teacherName: text(teacher.name, 140),
          classId: classId || text(teacher.assignedClassId, 120),
          title,
          place,
          scheduleType,
          days,
          date: scheduleType === 'date' ? date : '',
          startTime,
          endTime,
          notes,
          assignedById: scope.loginId,
          assignedByName: scope.displayName,
          assignedByRole: role,
          createdAt: now,
        })
        if (ex.duties.length > 2000) ex.duties.length = 2000
      } else if (action === 'delete-teacher-duty' && (role === 'principal' || role === 'accountant')) {
        const dutyId = text(body.id, 120)
        const existing = ex.duties.find((d) => d.id === dutyId)
        if (!existing) throw new Error('Teacher duty not found.')
        ex.duties = ex.duties.filter((d) => d.id !== dutyId)
      } else if (action === 'toggle-homework-status' && role === 'student') {
        const assignmentId = text(body.assignmentId, 120)
        if (!assignmentId) throw new Error('Homework entry not found.')
        const prevMap =
          ex.homeworkDone[scope.loginId] && typeof ex.homeworkDone[scope.loginId] === 'object' && !Array.isArray(ex.homeworkDone[scope.loginId])
            ? { ...(ex.homeworkDone[scope.loginId] as Record<string, boolean>) }
            : {}
        const nextDone = typeof body.done === 'boolean' ? body.done : !Boolean(prevMap[assignmentId])
        if (nextDone) prevMap[assignmentId] = true
        else delete prevMap[assignmentId]
        ex.homeworkDone[scope.loginId] = prevMap
        responseExtra.done = nextDone
      } else if (action === 'add-mcq-questions' && (role === 'teacher' || role === 'principal')) {
        const classes = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const defaultClassId = text(body.classId, 120) || scope.classId || ''
        const defaultSubject = text(body.subject, 100)
        const rawItems = Array.isArray(body.items) ? (body.items as Rec[]) : [body]
        if (!rawItems.length || rawItems.length > 200) throw new Error('Add between 1 and 200 questions at a time.')
        const created: Rec[] = []
        for (const item of rawItems) {
          const classId = text(item.classId, 120) || defaultClassId
          const subject = text(item.subject, 100) || defaultSubject
          const kind = text(item.kind, 20) === 'question' ? 'question' : 'mcq'
          const questionText = text(item.question, 1000)
          const marksNum = Number(item.marks)
          const marks = Number.isFinite(marksNum) && marksNum >= 1 && marksNum <= 100 ? Math.round(marksNum) : kind === 'mcq' ? 1 : 5
          if (!classId || !classes.some((c) => c.id === classId)) throw new Error('Choose a valid class for each question.')
          if (!subject || !questionText) throw new Error('Each item needs a subject and question text.')
          if (kind === 'mcq') {
            const rawOpts = Array.isArray(item.options) ? item.options.map((o) => text(o, 240)).filter(Boolean) : []
            if (rawOpts.length < 2 || rawOpts.length > 6) throw new Error('Each MCQ needs 2 to 6 options.')
            const correctIndex = Number(item.correctIndex)
            if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= rawOpts.length) {
              throw new Error('Select a valid correct option for each MCQ.')
            }
            created.push({
              id: randomUUID(),
              kind: 'mcq',
              classId,
              subject,
              question: questionText,
              options: rawOpts,
              correctIndex,
              marks,
              teacherId: scope.loginId,
              teacherName: scope.displayName,
              createdAt: now,
            })
          } else {
            created.push({
              id: randomUUID(),
              kind: 'question',
              classId,
              subject,
              question: questionText,
              answerKey: text(item.answerKey, 1000),
              marks,
              teacherId: scope.loginId,
              teacherName: scope.displayName,
              createdAt: now,
            })
          }
        }
        ex.mcqBank = [...created, ...ex.mcqBank].slice(0, 5000)
      } else if (action === 'delete-mcq-question' && (role === 'teacher' || role === 'principal')) {
        const qId = text(body.id, 120)
        const existing = ex.mcqBank.find((q) => q.id === qId)
        if (!existing || (role === 'teacher' && existing.teacherId !== scope.loginId && existing.classId !== scope.classId)) {
          throw new Error('Question not found.')
        }
        ex.mcqBank = ex.mcqBank.filter((q) => q.id !== qId)
      } else if (action === 'add-online-test' && (role === 'teacher' || role === 'principal')) {
        const classes = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const classId = text(body.classId, 120) || scope.classId || ''
        const subject = text(body.subject, 100)
        const title = text(body.title, 160)
        const date = text(body.date, 20)
        const rawMode = text(body.testMode, 20)
        const testMode = rawMode === 'mcqs' || rawMode === 'questions' ? rawMode : 'link'
        if (!classId || !classes.some((item) => item.id === classId)) throw new Error('Choose a valid class.')
        if (!subject || !validDate(date)) throw new Error('Enter a subject name and a valid test date.')

        let examLink = ''
        let testQuestions: Rec[] = []
        let totalMarks = 0

        if (testMode === 'link') {
          const parsedLink = safeTrackingUrl(body.examLink)
          if (!parsedLink) throw new Error('Enter a valid exam link starting with https:// or http://.')
          examLink = parsedLink
        } else {
          const selectedIds = Array.isArray(body.questionIds) ? body.questionIds.map((v) => text(v, 120)).filter(Boolean) : []
          const seenIds = new Set<string>()
          for (const id of selectedIds) {
            if (seenIds.has(id)) continue
            const fromBank = ex.mcqBank.find((q) => q.id === id)
            if (!fromBank) continue
            const qKind = fromBank.kind === 'question' ? 'question' : 'mcq'
            if (testMode === 'mcqs' && qKind !== 'mcq') continue
            seenIds.add(id)
            const cloned = {
              id: text(fromBank.id, 120) || randomUUID(),
              kind: qKind,
              question: text(fromBank.question, 1000),
              options: Array.isArray(fromBank.options) ? fromBank.options : undefined,
              correctIndex: typeof fromBank.correctIndex === 'number' ? fromBank.correctIndex : undefined,
              answerKey: text(fromBank.answerKey, 1000),
              marks: Number(fromBank.marks) || (qKind === 'mcq' ? 1 : 5),
            }
            testQuestions.push(cloned)
          }
          const inlineList = Array.isArray(body.questions) ? (body.questions as Rec[]) : []
          for (const rawQ of inlineList.slice(0, 100)) {
            const qText = text(rawQ.question, 1000)
            if (!qText) continue
            const marksNum = Number(rawQ.marks)
            const qKind = testMode === 'mcqs' ? 'mcq' : 'question'
            const marks = Number.isFinite(marksNum) && marksNum >= 1 && marksNum <= 100 ? Math.round(marksNum) : qKind === 'mcq' ? 1 : 5
            if (qKind === 'mcq') {
              const opts = Array.isArray(rawQ.options) ? rawQ.options.map((o) => text(o, 240)).filter(Boolean) : []
              const cIdx = Number(rawQ.correctIndex)
              if (opts.length < 2 || opts.length > 6 || !Number.isInteger(cIdx) || cIdx < 0 || cIdx >= opts.length) {
                throw new Error('Each MCQ needs at least 2 options and a valid correct answer.')
              }
              const qObj = { id: randomUUID(), kind: 'mcq', question: qText, options: opts, correctIndex: cIdx, marks }
              testQuestions.push(qObj)
              if (body.saveToBank !== false) {
                ex.mcqBank.unshift({ ...qObj, classId, subject, teacherId: scope.loginId, teacherName: scope.displayName, createdAt: now })
              }
            } else {
              const qObj = { id: randomUUID(), kind: 'question', question: qText, answerKey: text(rawQ.answerKey, 1000), marks }
              testQuestions.push(qObj)
              if (body.saveToBank !== false) {
                ex.mcqBank.unshift({ ...qObj, classId, subject, teacherId: scope.loginId, teacherName: scope.displayName, createdAt: now })
              }
            }
          }
          if (!testQuestions.length) {
            throw new Error(testMode === 'mcqs' ? 'Select or add at least 1 MCQ for this test.' : 'Select or add at least 1 question for this test.')
          }
          totalMarks = testQuestions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0)
          if (ex.mcqBank.length > 5000) ex.mcqBank.length = 5000
        }

        ex.onlineTests.unshift({
          id: randomUUID(),
          classId,
          subject,
          title,
          date,
          testMode,
          examLink,
          questions: testQuestions,
          totalMarks,
          teacherId: scope.loginId,
          teacherName: scope.displayName,
          createdAt: now,
        })
        if (ex.onlineTests.length > 2000) ex.onlineTests.length = 2000
      } else if (action === 'submit-online-test' && role === 'student') {
        const testId = text(body.testId, 120)
        const test = ex.onlineTests.find((t) => t.id === testId && t.classId === scope.classId)
        if (!test) throw new Error('Online test not found for your class.')
        const mode = text(test.testMode, 20)
        if (mode !== 'mcqs' && mode !== 'questions') throw new Error('This test uses an external exam link.')
        const testMidMs = new Date(`${String(test.date || '')}T12:00:00Z`).getTime()
        if (!Number.isFinite(testMidMs) || Math.abs(Date.now() - testMidMs) > 36 * 3600 * 1000) {
          throw new Error('This test can only be submitted on its scheduled test day.')
        }
        if (ex.onlineTestSubmissions.some((s) => s.testId === testId && s.studentAdm === scope.loginId)) {
          throw new Error('You have already submitted this test.')
        }
        const questions = Array.isArray(test.questions) ? (test.questions as Rec[]) : []
        const rawAnswers = body.answers && typeof body.answers === 'object' && !Array.isArray(body.answers) ? (body.answers as Rec) : {}
        let score = 0
        let totalMarks = 0
        const normalizedAnswers: Rec = {}
        for (const q of questions) {
          const qId = text(q.id, 120)
          const marks = Number(q.marks) || 1
          totalMarks += marks
          if ((q.kind || 'mcq') === 'mcq') {
            const chosen = rawAnswers[qId]
            const chosenIdx = chosen === null || chosen === undefined || chosen === '' ? -1 : Number(chosen)
            if (Number.isInteger(chosenIdx) && chosenIdx >= 0 && chosenIdx < (Array.isArray(q.options) ? q.options.length : 6)) {
              normalizedAnswers[qId] = chosenIdx
              if (chosenIdx === Number(q.correctIndex)) score += marks
            } else {
              normalizedAnswers[qId] = -1
            }
          } else {
            normalizedAnswers[qId] = text(rawAnswers[qId], 3000)
          }
        }
        ex.onlineTestSubmissions.unshift({
          id: randomUUID(),
          testId,
          classId: scope.classId,
          studentAdm: scope.loginId,
          studentName: scope.displayName,
          answers: normalizedAnswers,
          score,
          totalMarks,
          graded: mode === 'mcqs',
          submittedAt: now,
        })
        if (ex.onlineTestSubmissions.length > 10000) ex.onlineTestSubmissions.length = 10000
      } else if (action === 'delete-online-test' && (role === 'teacher' || role === 'principal')) {
        const testId = text(body.id, 120)
        const existing = ex.onlineTests.find((t) => t.id === testId)
        if (!existing || (role === 'teacher' && existing.teacherId !== scope.loginId && existing.classId !== scope.classId)) {
          throw new Error('Online test not found.')
        }
        ex.onlineTests = ex.onlineTests.filter((t) => t.id !== testId)
        ex.onlineTestSubmissions = ex.onlineTestSubmissions.filter((s) => s.testId !== testId)
      } else if (action === 'apply-leave' && role === 'student') {
        const subject = text(body.subject, 160)
        const reason = text(body.description ?? body.reason ?? body.text, 2000)
        const fromDate = text(body.fromDate)
        const toDate = text(body.toDate || body.fromDate)
        const photos = fileList(body.photos, 1)
        const profile = studentProfile(scope.loginId)
        if (!profile || !validDate(fromDate) || !validDate(toDate) || toDate < fromDate) {
          throw new Error('Choose valid from and to leave dates.')
        }
        if (!subject) {
          throw new Error('Enter the reason for the leave.')
        }
        if (ex.leaves.some((leave) => leave.studentAdm === scope.loginId && String(leave.fromDate ?? '') <= toDate && String(leave.toDate ?? '') >= fromDate)) {
          throw new Error('A leave request already exists for one or more of these dates.')
        }
        ex.leaves.unshift({
          id: randomUUID(),
          studentAdm: scope.loginId,
          studentName: scope.displayName,
          classId: profile.classId,
          subject,
          reason,
          fromDate,
          toDate,
          photos,
          status: 'pending',
          createdAt: now,
        })
        if (ex.leaves.length > 5000) ex.leaves.length = 5000
      } else if (action === 'request-profile-edit' && role === 'student') {
        const message = text(body.text, 1200)
        const profile = studentProfile(scope.loginId)
        if (!profile || !message) throw new Error('Write a message describing the profile correction you need.')
        ex.profileRequests.unshift({ id: randomUUID(), studentAdm: scope.loginId, studentName: scope.displayName, classId: profile.classId, text: message, status: 'pending', createdAt: now })
        if (ex.profileRequests.length > 5000) ex.profileRequests.length = 5000
      } else if (action === 'cancel-leave' && role === 'student') {
        const leave = ex.leaves.find((l) => l.id === body.id && l.studentAdm === scope.loginId)
        if (!leave || leave.status !== 'pending') throw new Error('Only pending requests can be cancelled.')
        ex.leaves = ex.leaves.filter((l) => l.id !== leave.id)
      } else if (action === 'decide-leave' && (role === 'teacher' || role === 'principal')) {
        const leave = ex.leaves.find((l) => l.id === body.id)
        const status = text(body.status)
        if (!leave || !['approved', 'rejected'].includes(status)) throw new Error('Leave request not found.')
        if (role === 'teacher' && leave.classId !== scope.classId) throw new Error('This request belongs to another class.')
        const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
        const todayUtc = new Date().toISOString().slice(0, 10)
        const earliestToday = todayIst <= todayUtc ? todayIst : todayUtc
        const fromDate = String(leave.fromDate ?? '')
        const toDate = String(leave.toDate || fromDate)
        const dateArrived = Boolean(fromDate) && fromDate <= earliestToday
        if (leave.decidedByRole === 'principal' && role !== 'principal') {
          throw new Error('Principal decision is final and cannot be changed.')
        }
        if (role === 'teacher') {
          if (leave.status !== 'pending' && dateArrived) {
            throw new Error('The leave date has arrived. Status can no longer be changed.')
          }
          if (leave.status === 'pending' && toDate && toDate < earliestToday) {
            throw new Error('This leave date has already passed.')
          }
        }
        leave.status = status
        leave.decidedByRole = role
        leave.decidedBy = scope.displayName
        leave.decidedAt = now
        const leaveTitle = `Leave ${status}`
        ex.notifications = ex.notifications.filter((n) => !(n.studentAdm === leave.studentAdm && (n.title === leaveTitle || n.leaveId === leave.id)))
        ex.notifications.unshift({
          id: randomUUID(), studentAdm: leave.studentAdm, leaveId: leave.id, title: leaveTitle,
          body: `Your leave from ${leave.fromDate} to ${leave.toDate} was ${status} by ${scope.displayName}.`, date: now.slice(0, 10), read: false,
        })
      } else if (action === 'add-driver' && (role === 'principal' || role === 'accountant')) {
        const vanName = text(body.vanName, 100) || text(body.vehicle, 60)
        const name = text(body.name, 120)
        const rawPhone = text(body.phone, 30)
        if (rawPhone && /[a-zA-Z]/.test(rawPhone)) throw new Error('Phone number must contain only numbers.')
        const phone = rawPhone.replace(/\D/g, '')
        const vehicle = text(body.vehicle, 60)
        const routeName = text(body.routeName, 140)
        const trackingUrl = safeTrackingUrl(body.trackingUrl)
        const stops = normalizeStops(body.stops)
        if (!vanName || !name || !vehicle || (rawPhone && (phone.length < 7 || phone.length > 15))) throw new Error('Enter a van name, driver name, van number, and valid numeric phone number.')
        if (trackingUrl === null) throw new Error('Enter a valid live location tracking link starting with https:// or http://.')
        ex.drivers.unshift({ id: randomUUID(), vanName, name, phone, vehicle, routeName, stops, trackingUrl, createdAt: now })
        if (ex.drivers.length > 500) ex.drivers.length = 500
      } else if (action === 'update-driver' && (role === 'principal' || role === 'accountant')) {
        const driverId = text(body.driverId, 120)
        const driver = ex.drivers.find((item) => item.id === driverId)
        if (!driver) throw new Error('Van folder not found.')
        const vanName = text(body.vanName, 100) || text(body.vehicle, 60)
        const name = text(body.name, 120)
        const rawPhone = text(body.phone, 30)
        if (rawPhone && /[a-zA-Z]/.test(rawPhone)) throw new Error('Phone number must contain only numbers.')
        const phone = rawPhone.replace(/\D/g, '')
        const vehicle = text(body.vehicle, 60)
        const routeName = text(body.routeName, 140)
        const trackingUrl = safeTrackingUrl(body.trackingUrl)
        const stops = normalizeStops(body.stops)
        if (!vanName || !name || !vehicle || (rawPhone && (phone.length < 7 || phone.length > 15))) throw new Error('Enter a van name, driver name, van number, and valid numeric phone number.')
        if (trackingUrl === null) throw new Error('Enter a valid live location tracking link starting with https:// or http://.')
        Object.assign(driver, { vanName, name, phone, vehicle, routeName, stops, trackingUrl, updatedAt: now })
        Object.values(ex.transport).forEach((assignment) => {
          if (assignment.driverId === driverId) {
            Object.assign(assignment, { vanName, driver: name, driverPhone: phone, vehicle, routeName, trackingUrl, updatedAt: now })
          }
        })
      } else if (action === 'delete-driver' && (role === 'principal' || role === 'accountant')) {
        const driverId = text(body.driverId, 120)
        if (!ex.drivers.some((driver) => driver.id === driverId)) throw new Error('Van folder not found.')
        if (Object.values(ex.transport).some((assignment) => assignment.driverId === driverId)) throw new Error('Unassign students from this van before removing the folder.')
        ex.drivers = ex.drivers.filter((driver) => driver.id !== driverId)
      } else if (action === 'set-transport' && (role === 'principal' || role === 'accountant' || role === 'teacher')) {
        const adm = text(body.adm, 120)
        const profile = studentProfile(adm)
        if (!profile || (role === 'teacher' && (!scope.classId || profile.classId !== scope.classId))) throw new Error('You can only assign transport to students in your class.')
        const km = Number(body.km)
        const from = text(body.from, 200)
        const driverId = text(body.driverId, 120)
        const driver = ex.drivers.find((item) => item.id === driverId)
        if (!Number.isFinite(km) || km < 0 || km > 500 || !from || !driver) throw new Error('Choose a school-managed van, enter a valid distance and pickup location.')
        const current = ex.transport[adm] ?? {}
        ex.transport[adm] = {
          ...current,
          km,
          from,
          driverId: driver.id,
          vanName: driver.vanName || driver.vehicle || driver.name,
          driver: driver.name,
          driverPhone: driver.phone || '',
          vehicle: driver.vehicle,
          routeName: driver.routeName || '',
          trackingUrl: driver.trackingUrl || '',
          updatedAt: now,
        }
      } else if (action === 'clear-transport' && (role === 'principal' || role === 'accountant' || role === 'teacher')) {
        const adm = text(body.adm, 120)
        const profile = studentProfile(adm)
        if (!profile || (role === 'teacher' && (!scope.classId || profile.classId !== scope.classId))) throw new Error('Student not found in your class.')
        delete ex.transport[adm]
      } else if (action === 'pay-subscription' && role === 'principal') {
        throw new Error('Pay your monthly subscription via Razorpay Checkout so the payment is genuinely verified before marking it paid.')
      } else if (action === 'add-book' && (role === 'librarian' || role === 'principal' || role === 'teacher')) {
        const title = text(body.title, 160)
        const author = text(body.author, 120)
        const rawUrl = text(body.url, 600)
        const files = fileList(body.files, 8)
        const validUrl = (/^https?:\/\//i.test(rawUrl) || fileUrl(rawUrl)) ? rawUrl : (files[0]?.url || '')
        const level = text(body.level, 40) || 'Other'
        const rawClassNo = Number(body.classNo)
        const classNo = Number.isInteger(rawClassNo) && rawClassNo >= 1 && rawClassNo <= 12 ? rawClassNo : undefined
        const classId = text(body.classId, 120)
        const className = text(body.className, 120)
        const subject = text(body.subject, 100)
        if (!title || !validUrl) throw new Error('Enter a book title and upload a PDF/image or provide a valid http(s) link.')
        ex.elibrary.unshift({
          id: randomUUID(),
          kind: 'book',
          title,
          author,
          url: validUrl,
          files,
          level,
          ...(classNo ? { classNo } : {}),
          ...(classId ? { classId } : {}),
          ...(className ? { className } : {}),
          ...(subject ? { subject } : {}),
          addedBy: scope.displayName,
          addedByRole: role,
          addedAt: now,
        })
        if (ex.elibrary.length > 2000) ex.elibrary.length = 2000
      } else if (action === 'update-book' && (role === 'librarian' || role === 'principal' || role === 'teacher')) {
        const book = ex.elibrary.find((b) => b.id === body.id)
        const title = text(body.title, 160)
        const rawUrl = text(body.url, 600)
        const files = body.files !== undefined ? fileList(body.files, 8) : (Array.isArray(book?.files) ? book.files : [])
        const validUrl = (/^https?:\/\//i.test(rawUrl) || fileUrl(rawUrl)) ? rawUrl : (Array.isArray(files) && files[0] && typeof (files[0] as Rec).url === 'string' ? String((files[0] as Rec).url) : '')
        if (!book || !title || !validUrl) throw new Error('Book not found or invalid link/file.')
        book.title = title
        book.author = text(body.author, 120)
        book.url = validUrl
        book.files = files
        book.level = text(body.level, 40) || String(book.level || 'Other')
        if (body.classNo !== undefined) {
          const rawClassNo = Number(body.classNo)
          if (Number.isInteger(rawClassNo) && rawClassNo >= 1 && rawClassNo <= 12) book.classNo = rawClassNo
        }
        if (body.classId !== undefined) book.classId = text(body.classId, 120)
        if (body.className !== undefined) book.className = text(body.className, 120)
        if (body.subject !== undefined) book.subject = text(body.subject, 100)
      } else if (action === 'delete-book' && (role === 'librarian' || role === 'principal' || role === 'teacher')) {
        ex.elibrary = ex.elibrary.filter((b) => b.id !== body.id)
      } else if (action === 'add-pyq-resource' && (role === 'librarian' || role === 'principal' || role === 'teacher')) {
        const classNo = Number(body.classNo)
        const classId = text(body.classId, 120)
        const className = text(body.className, 120)
        const subject = text(body.subject, 100)
        const files = fileList(body.files, 8)
        const rawUrl = text(body.url, 600)
        const linkTitle = text(body.title, 160)
        const extraLinks = /^https?:\/\//i.test(rawUrl) ? [{ url: rawUrl, name: linkTitle || `${subject} PYQ Link` }] : []
        const allItems = [...files, ...extraLinks]
        if (!Number.isInteger(classNo) || classNo < 1 || classNo > 12 || !subject || !allItems.length) {
          throw new Error('Choose a class, subject and at least one PDF, photo, or link.')
        }
        const existing = ex.elibrary.find((item) => item.kind === 'pyq' && Number(item.classNo) === classNo && String(item.subject).toLowerCase() === subject.toLowerCase())
        if (existing) {
          const currentFiles = Array.isArray(existing.files) ? (existing.files as Rec[]) : []
          existing.files = [...currentFiles, ...allItems.filter((file) => !currentFiles.some((current) => current.url === file.url))].slice(0, 200)
          if (classId) existing.classId = classId
          if (className) existing.className = className
          existing.addedBy = scope.displayName
          existing.addedByRole = role
          existing.addedAt = now
        } else {
          ex.elibrary.unshift({
            id: randomUUID(),
            kind: 'pyq',
            classNo,
            ...(classId ? { classId } : {}),
            ...(className ? { className } : {}),
            subject,
            files: allItems,
            addedBy: scope.displayName,
            addedByRole: role,
            addedAt: now,
          })
        }
        if (ex.elibrary.length > 2000) ex.elibrary.length = 2000
      } else if (action === 'delete-pyq-resource' && (role === 'librarian' || role === 'principal' || role === 'teacher')) {
        const resource = ex.elibrary.find((item) => item.id === body.id && item.kind === 'pyq')
        if (!resource) throw new Error('Previous-year paper folder not found.')
        ex.elibrary = ex.elibrary.filter((item) => item.id !== resource.id)
      } else if (action === 'read-notifications' && ['student', 'teacher', 'principal', 'accountant', 'librarian'].includes(role)) {
        const targetNotifId = text(body.id, 120)
        ex.notifications.forEach((n) => {
          if (n.kind === 'chat') return
          if (targetNotifId && n.id !== targetNotifId) return
          if (role === 'student' && n.studentAdm === scope.loginId) n.read = true
          else if (role === 'teacher' && (n.teacherId === scope.loginId || (n.targetRole === 'teacher' && (!n.classId || n.classId === scope.classId)))) n.read = true
          else if (role === 'principal' && n.targetRole === 'principal') n.read = true
          else if ((role === 'accountant' || role === 'librarian') && n.targetRole === role && (!n.targetLoginId || n.targetLoginId === scope.loginId)) n.read = true
        })
      } else if (action === 'save-event' && (role === 'principal' || role === 'accountant')) {
        const eventId = text(body.id, 120)
        const kind = text(body.kind, 20)
        const title = text(body.title, 140)
        const startDate = text(body.startDate, 20)
        const endDate = text(body.endDate || body.startDate, 20)
        const venue = text(body.venue, 120)
        const description = text(body.description, 1500)
        if (!['event', 'holiday'].includes(kind)) throw new Error('Select whether this entry is an Event or a Holiday.')
        if (!title || !validDate(startDate) || !validDate(endDate) || endDate < startDate) {
          throw new Error('Enter a title and valid start/end dates.')
        }
        const existing = eventId ? ex.events.find((item) => item.id === eventId) : null
        if (eventId && !existing) throw new Error('Event or holiday entry not found.')
        if (existing) {
          Object.assign(existing, {
            kind,
            title,
            startDate,
            endDate,
            venue,
            description,
            updatedBy: scope.displayName,
            updatedByRole: role,
            updatedAt: now,
          })
        } else {
          ex.events.unshift({
            id: randomUUID(),
            kind,
            title,
            startDate,
            endDate,
            venue,
            description,
            updatedBy: scope.displayName,
            updatedByRole: role,
            createdAt: now,
            updatedAt: now,
          })
          if (ex.events.length > 1000) ex.events.length = 1000
        }
      } else if (action === 'delete-event' && (role === 'principal' || role === 'accountant')) {
        const eventId = text(body.id, 120)
        const before = ex.events.length
        ex.events = ex.events.filter((item) => item.id !== eventId)
        if (ex.events.length === before) throw new Error('Event or holiday entry not found.')
      } else if (action === 'set-urgent-announcement' && role === 'principal') {
        const active = body.active !== false
        if (!active) {
          ex.urgentAnnouncement = null
        } else {
          const title = text(body.title, 120) || 'Urgent Announcement'
          const message = text(body.message, 600)
          if (!message) throw new Error('Enter an urgent emergency message to broadcast.')
          ex.urgentAnnouncement = {
            id: randomUUID(),
            active: true,
            title,
            message,
            updatedBy: scope.displayName,
            updatedByRole: role,
            updatedAt: now,
          }
        }
      } else if (action === 'toggle-teacher-lock' && role === 'principal') {
        const teacherId = text(body.teacherId, 120)
        const nextLocked = Boolean(body.locked)
        const target = teachersList.find((t) => t.id === teacherId)
        if (!target || typeof body.locked !== 'boolean') throw new Error('Teacher not found.')
        target.locked = nextLocked
        target.lockedAt = nextLocked ? now : undefined
        target.lockedBy = nextLocked ? scope.displayName : undefined
        await tx.update(portalSchoolData).set({ data: { ...data, teachers: teachersList, extras: ex }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
        return
      } else if (action === 'toggle-student-lock' && role === 'principal') {
        const adm = text(body.studentAdm || body.adm, 120)
        const nextLocked = Boolean(body.locked)
        const targetStu = studentProfile(adm)
        if (!targetStu || typeof body.locked !== 'boolean') throw new Error('Student not found.')
        targetStu.locked = nextLocked
        targetStu.lockedAt = nextLocked ? now : undefined
        targetStu.lockedBy = nextLocked ? scope.displayName : undefined
        await tx.update(portalSchoolData).set({ data: { ...data, students, extras: ex }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
        return
      } else if (action === 'toggle-staff-pro-lock' && role === 'principal') {
        const staffId = text(body.staffId, 120)
        const nextLocked = Boolean(body.locked)
        if (!staffId || typeof body.locked !== 'boolean') throw new Error('Staff member not found.')
        if (!ex.staffProfiles || typeof ex.staffProfiles !== 'object') ex.staffProfiles = {}
        const prev = ex.staffProfiles[staffId] && typeof ex.staffProfiles[staffId] === 'object' ? { ...ex.staffProfiles[staffId] } : {}
        ex.staffProfiles[staffId] = {
          ...prev,
          locked: nextLocked,
          lockedAt: nextLocked ? now : undefined,
          lockedBy: nextLocked ? scope.displayName : undefined,
          updatedAt: now,
        }
        responseExtra.staffProfile = ex.staffProfiles[staffId]
      } else if (action === 'save-staff-pro-profile' && role === 'principal') {
        const staffId = text(body.staffId, 120)
        if (!staffId) throw new Error('Staff ID is required.')
        const rawPhone = text(body.phone, 40)
        if (rawPhone && /[a-zA-Z]/.test(rawPhone)) throw new Error('Phone number must contain only numbers.')
        const phone = rawPhone.replace(/\D/g, '')
        const email = text(body.email, 160).toLowerCase()
        const address = text(body.address, 320)
        const assignedClassId = text(body.assignedClassId, 120)
        const qualification = text(body.qualification, 140)
        const designation = text(body.designation, 120)
        const joinedAt = text(body.joinedAt, 20)
        const rawGender = text(body.gender, 20).toLowerCase()
        const gender = ['male', 'female', 'other'].includes(rawGender) ? rawGender : ''
        const rawBlood = text(body.bloodGroup, 10).toUpperCase()
        const bloodGroup = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(rawBlood) ? rawBlood : ''
        const dob = text(body.dob, 20)
        if (rawPhone && (phone.length < 7 || phone.length > 15)) throw new Error('Enter a valid numeric phone number (7–15 digits).')
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Enter a valid email address.')
        if (joinedAt && !validDate(joinedAt)) throw new Error('Enter a valid date of joining.')
        if (dob && !validDate(dob)) throw new Error('Enter a valid date of birth.')
        const classesList = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const validAssignedClass = assignedClassId && classesList.some((c) => c.id === assignedClassId) ? assignedClassId : ''
        if (!ex.staffProfiles || typeof ex.staffProfiles !== 'object') ex.staffProfiles = {}
        const prev = ex.staffProfiles[staffId] && typeof ex.staffProfiles[staffId] === 'object' ? { ...ex.staffProfiles[staffId] } : {}
        ex.staffProfiles[staffId] = {
          ...prev,
          phone,
          email,
          address,
          assignedClassId: validAssignedClass,
          qualification,
          designation: designation || String(prev.designation || ''),
          joinedAt: joinedAt || String(prev.joinedAt || now.slice(0, 10)),
          gender: gender || String(prev.gender || ''),
          bloodGroup,
          dob,
          updatedAt: now,
          updatedBy: scope.displayName,
        }
        if (gender === 'male' || gender === 'female') {
          ex.genders[staffId] = gender
        }
        responseExtra.staffProfile = ex.staffProfiles[staffId]
      } else if (action === 'save-principal-profile' && role === 'principal') {
        const rawPhone = text(body.phone, 40)
        if (rawPhone && /[a-zA-Z]/.test(rawPhone)) throw new Error('Phone number must contain only numbers.')
        const phone = rawPhone.replace(/\D/g, '')
        const email = text(body.email, 160).toLowerCase()
        const address = text(body.address, 320)
        const qualification = text(body.qualification, 140)
        const rawGender = text(body.gender, 20).toLowerCase()
        const gender = ['male', 'female', 'other'].includes(rawGender) ? rawGender : ''
        const rawBlood = text(body.bloodGroup, 10).toUpperCase()
        const bloodGroup = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].includes(rawBlood) ? rawBlood : ''
        const dob = text(body.dob, 20)
        const joinedAt = text(body.joinedAt, 20)
        if (rawPhone && (phone.length < 7 || phone.length > 15)) throw new Error('Enter a valid numeric phone number (7–15 digits).')
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Enter a valid email address.')
        if (dob && !validDate(dob)) throw new Error('Enter a valid date of birth.')
        if (joinedAt && !validDate(joinedAt)) throw new Error('Enter a valid date of joining.')
        const prev = ex.principalProfile && typeof ex.principalProfile === 'object' ? { ...ex.principalProfile } : {}
        ex.principalProfile = {
          ...prev,
          phone,
          email,
          address,
          qualification,
          gender,
          bloodGroup,
          dob,
          joinedAt,
          updatedAt: now,
        }
        if (gender === 'male' || gender === 'female') {
          ex.genders[scope.loginId] = gender
        }
        responseExtra.principalProfile = ex.principalProfile
      } else if (action === 'update-student-profile' && (role === 'principal' || role === 'accountant' || role === 'teacher')) {
        const adm = text(body.adm, 120)
        const targetStu = studentProfile(adm)
        if (!targetStu) throw new Error('Student not found.')
        if (role === 'teacher' && (!scope.classId || targetStu.classId !== scope.classId)) {
          throw new Error('You can only edit details for students in your assigned class.')
        }
        const safePhotoUrl = (value: unknown) => {
          const raw = typeof value === 'string' ? value.trim().slice(0, 120000) : ''
          if (!raw) return ''
          if (/^\/api\/portal-files\?id=[0-9a-f-]{36}$/i.test(raw)) return raw
          if (/^https?:\/\/[^\s"'<>]+$/i.test(raw)) return raw
          if (/^data:image\/(png|jpeg|jpg);base64,[a-z0-9+/=]+$/i.test(raw)) return raw
          throw new Error('Upload a valid PNG, JPG, or JPEG image.')
        }
        const nextName = text(body.name, 140)
        const rollNo = text(body.rollNo, 40)
        const fatherName = text(body.fatherName, 140)
        const motherName = text(body.motherName, 140)
        const rawGender = text(body.gender, 20).toLowerCase()
        const gender = ['male', 'female', 'other'].includes(rawGender) ? rawGender : ''
        const bloodGroup = text(body.bloodGroup, 20)
        const address = text(body.address, 320)
        const dob = text(body.dob, 20)
        const doj = text(body.doj, 20)
        const vanAssigned = text(body.vanAssigned, 140)
        const vanDriverId = text(body.vanDriverId, 120)
        const averageAttendance = text(body.averageAttendance, 30)
        const averageMarks = text(body.averageMarks, 30)
        const email = text(body.email, 160).toLowerCase()
        const rawPhone = text(body.phone, 40)
        if (rawPhone && /[a-zA-Z]/.test(rawPhone)) throw new Error('Phone number must contain only numbers.')
        const phone = rawPhone.replace(/\D/g, '')
        if (dob && !validDate(dob)) throw new Error('Enter a valid date of birth.')
        if (doj && !validDate(doj)) throw new Error('Enter a valid date of joining.')
        if (rawPhone && (phone.length < 7 || phone.length > 15)) throw new Error('Enter a valid numeric phone number (7–15 digits).')
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Enter a valid email address.')
        if (averageAttendance && !/^\d{1,3}(\.\d{1,2})?\s*%?$/.test(averageAttendance)) {
          throw new Error('Enter valid average attendance (e.g. 88% or 88).')
        }
        if (averageMarks && !/^\d{1,4}(\.\d{1,2})?(\s*\/\s*\d{1,4}|\s*%)?$/.test(averageMarks)) {
          throw new Error('Enter valid average marks (e.g. 85% or 425/500).')
        }
        // Teachers are NOT allowed to upload or modify student profile photos.
        const canEditStudentPhoto = role === 'principal' || role === 'accountant'
        const photoUrl = canEditStudentPhoto && body.photoUrl !== undefined
          ? safePhotoUrl(body.photoUrl)
          : String(targetStu.photoUrl || '')
        if (nextName) {
          targetStu.name = nextName
          targetStu.initials = nextName.split(/\s+/).filter(Boolean).map((p) => p[0]).join('').toUpperCase().slice(0, 2) || 'ST'
          await tx
            .update(portalAccounts)
            .set({ displayName: nextName, updatedAt: new Date() })
            .where(and(eq(portalAccounts.schoolId, schoolId), eq(portalAccounts.loginId, String(targetStu.adm || adm)), eq(portalAccounts.role, 'student')))
        }
        targetStu.rollNo = rollNo
        targetStu.fatherName = fatherName
        targetStu.motherName = motherName
        if (gender) {
          targetStu.gender = gender
          ex.genders[adm] = gender === 'female' ? 'female' : 'male'
        }
        targetStu.bloodGroup = bloodGroup
        targetStu.address = address
        if (dob) targetStu.dob = dob
        else if (body.dob === '') targetStu.dob = ''
        if (doj) targetStu.doj = doj
        targetStu.email = email
        targetStu.phone = phone
        if (canEditStudentPhoto && photoUrl) targetStu.photoUrl = photoUrl
        targetStu.averageAttendance = averageAttendance
        targetStu.averageMarks = averageMarks

        let resolvedVan = vanAssigned
        const matchedDriver = vanDriverId
          ? ex.drivers.find((d) => d.id === vanDriverId)
          : (vanAssigned ? ex.drivers.find((d) => String(d.vanName || '').toLowerCase() === vanAssigned.toLowerCase() || String(d.vehicle || '').toLowerCase() === vanAssigned.toLowerCase()) : null)
        if (matchedDriver) {
          resolvedVan = String(matchedDriver.vanName || matchedDriver.vehicle || matchedDriver.name)
          const existingTr = ex.transport[adm] ?? {}
          ex.transport[adm] = {
            km: typeof existingTr.km === 'number' ? existingTr.km : 0,
            from: text(existingTr.from, 200) || address || 'Assigned Route',
            ...existingTr,
            driverId: matchedDriver.id,
            vanName: resolvedVan,
            driver: matchedDriver.name,
            driverPhone: matchedDriver.phone || '',
            vehicle: matchedDriver.vehicle,
            routeName: matchedDriver.routeName || '',
            trackingUrl: matchedDriver.trackingUrl || '',
            updatedAt: now,
          }
        }
        targetStu.vanAssigned = resolvedVan
        targetStu.updatedAt = now
        targetStu.updatedBy = scope.displayName
        await tx.update(portalSchoolData).set({ data: { ...data, students, extras: ex }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
        return
      } else if (action === 'unlock-secure-folder' && (role === 'principal' || role === 'accountant')) {
        const ok = await verifySecureFolderPassword(body.password, ex.secureFolder)
        if (!ok) throw new Error('Incorrect Secure Folder password.')
        responseExtra.unlocked = true
        responseExtra.secureFolder = sanitizeSecureFolder(ex.secureFolder)
        return
      } else if (action === 'toggle-online-payments' && (role === 'principal' || role === 'accountant')) {
        const ok = await verifySecureFolderPassword(body.securePassword, ex.secureFolder)
        if (!ok) throw new Error('Enter the valid Secure Folder password to change online payments.')
        const prevSf = ex.secureFolder && typeof ex.secureFolder === 'object' ? { ...ex.secureFolder } : {}
        const enabled = Boolean(body.enabled)
        const nextSf: Rec = {
          ...prevSf,
          onlinePaymentsEnabled: enabled,
          updatedAt: now,
          updatedBy: scope.displayName,
        }
        ex.secureFolder = nextSf
        responseExtra.secureFolder = sanitizeSecureFolder(nextSf)
      } else if (action === 'get-secure-folder-passwords' && role === 'principal') {
        const ok = await verifySecureFolderPassword(body.securePassword, ex.secureFolder)
        if (!ok) throw new Error('Enter the valid Secure Folder password to view user passwords.')
        const acctRows = await tx
          .select({
            loginId: portalAccounts.loginId,
            displayName: portalAccounts.displayName,
            role: portalAccounts.role,
          })
          .from(portalAccounts)
          .where(and(eq(portalAccounts.schoolId, schoolId), eq(portalAccounts.active, true)))
        const storedMap = ex.secureFolder && typeof ex.secureFolder === 'object' && ex.secureFolder.userPasswords && typeof ex.secureFolder.userPasswords === 'object'
          ? (ex.secureFolder.userPasswords as Record<string, string>)
          : {}
        const passwordMap: Record<string, string> = {}
        const accountsList: { loginId: string; displayName: string; role: string; password: string }[] = []
        for (const row of acctRows) {
          const key = row.loginId.toLowerCase()
          const raw = storedMap[key]
          const saved = typeof raw === 'string' ? raw.trim() : ''
          if (!saved) continue
          passwordMap[key] = saved
          accountsList.push({
            loginId: row.loginId,
            displayName: row.displayName,
            role: row.role,
            password: saved,
          })
        }
        responseExtra.userPasswords = passwordMap
        responseExtra.accounts = accountsList
        return
      } else if (action === 'update-secure-folder-user-password' && role === 'principal') {
        const ok = await verifySecureFolderPassword(body.securePassword, ex.secureFolder)
        if (!ok) throw new Error('Enter the valid Secure Folder password to edit user passwords.')
        const targetLoginId = text(body.loginId, 120)
        const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''
        if (!targetLoginId) throw new Error('Choose a valid user account.')
        if (newPassword.length < 4 || newPassword.length > 256) {
          throw new Error('Use a password between 4 and 256 characters.')
        }
        const [target] = await tx
          .select()
          .from(portalAccounts)
          .where(and(
            eq(portalAccounts.schoolId, schoolId),
            eq(portalAccounts.active, true),
            sql`lower(${portalAccounts.loginId}) = lower(${targetLoginId})`,
          ))
          .limit(1)
        if (!target || !['principal', 'teacher', 'student', 'librarian', 'accountant'].includes(target.role)) {
          throw new Error('Account not found in your school.')
        }
        await tx
          .update(portalAccounts)
          .set({ passwordHash: await hashPassword(newPassword), mustChangePassword: false, updatedAt: new Date() })
          .where(eq(portalAccounts.id, target.id))
        if (target.loginId.toLowerCase() !== scope.loginId.toLowerCase()) {
          await tx.delete(portalAuthSessions).where(eq(portalAuthSessions.accountId, target.id))
        }
        const prevSf = ex.secureFolder && typeof ex.secureFolder === 'object' ? { ...ex.secureFolder } : {}
        const prevPasswords = prevSf.userPasswords && typeof prevSf.userPasswords === 'object' && !Array.isArray(prevSf.userPasswords)
          ? { ...(prevSf.userPasswords as Record<string, string>) }
          : {}
        prevPasswords[target.loginId.toLowerCase()] = newPassword
        ex.secureFolder = {
          ...prevSf,
          userPasswords: prevPasswords,
          updatedAt: now,
          updatedBy: scope.displayName,
        }
        responseExtra.updatedLoginId = target.loginId
        responseExtra.updatedPassword = newPassword
      } else if (action === 'save-secure-folder' && (role === 'principal' || role === 'accountant')) {
        const ok = await verifySecureFolderPassword(body.securePassword, ex.secureFolder)
        if (!ok) throw new Error('Enter the valid Secure Folder password to save changes.')
        const prevSf = ex.secureFolder && typeof ex.secureFolder === 'object' ? { ...ex.secureFolder } : {}
        const upiId = body.upiId !== undefined ? text(body.upiId, 120) : text(prevSf.upiId, 120)
        const schoolPhone = body.schoolPhone !== undefined ? text(body.schoolPhone, 30) : text(prevSf.schoolPhone, 30)
        const rawWaUrl = body.whatsappApiUrl !== undefined ? text(body.whatsappApiUrl, 400) : text(prevSf.whatsappApiUrl, 400)
        const whatsappApiUrl = rawWaUrl ? safeTrackingUrl(rawWaUrl) : ''
        if (whatsappApiUrl === null) throw new Error('Enter a valid WhatsApp API URL starting with https:// or http://.')
        if (upiId && !/^[a-zA-Z0-9._-]{2,80}@[a-zA-Z0-9.-]{2,40}$/.test(upiId)) {
          throw new Error('Enter a valid UPI ID (e.g., school@upi).')
        }
        if (schoolPhone && !/^[+0-9() .-]{5,30}$/.test(schoolPhone)) {
          throw new Error('Enter a valid school phone number.')
        }
        const paymentGatewayId = body.paymentGatewayId !== undefined ? text(body.paymentGatewayId, 160) : text(prevSf.paymentGatewayId, 160)
        const prevQr = typeof prevSf.paymentQrUrl === 'string' && fileUrl(prevSf.paymentQrUrl) ? prevSf.paymentQrUrl : ''
        const paymentQrUrl = body.clearPaymentQr === true
          ? ''
          : (typeof body.paymentQrUrl === 'string' && body.paymentQrUrl.trim()
              ? (fileUrl(body.paymentQrUrl.trim()) ? body.paymentQrUrl.trim() : (() => { throw new Error('Upload a valid PNG, JPG, or JPEG Payment QR image.') })())
              : prevQr)
        const onlinePaymentsEnabled = body.onlinePaymentsEnabled !== undefined
          ? Boolean(body.onlinePaymentsEnabled)
          : Boolean(prevSf.onlinePaymentsEnabled)
        const nextSf: Rec = {
          ...prevSf,
          onlinePaymentsEnabled,
          upiId,
          paymentQrUrl,
          schoolPhone,
          whatsappApiUrl,
          paymentGatewayId,
          updatedAt: now,
          updatedBy: scope.displayName,
        }
        if (body.clearWhatsappKey === true) {
          delete nextSf.whatsappApiKey
        } else if (typeof body.whatsappApiKey === 'string' && body.whatsappApiKey.trim()) {
          nextSf.whatsappApiKey = body.whatsappApiKey.trim().slice(0, 500)
        }
        if (body.clearPaymentKey === true) {
          delete nextSf.paymentGatewayKey
        } else if (typeof body.paymentGatewayKey === 'string' && body.paymentGatewayKey.trim()) {
          nextSf.paymentGatewayKey = body.paymentGatewayKey.trim().slice(0, 500)
        }
        delete nextSf.youpiConfig
        delete nextSf.paymentGatewayProvider
        ex.secureFolder = nextSf
        responseExtra.secureFolder = sanitizeSecureFolder(nextSf)
      } else if (action === 'change-secure-folder-password' && role === 'principal') {
        const newPassword = typeof body.newPassword === 'string' ? body.newPassword.trim() : ''
        if (newPassword.length < 4 || newPassword.length > 64) {
          throw new Error('Use a Secure Folder password between 4 and 64 characters.')
        }
        const prevSf = ex.secureFolder && typeof ex.secureFolder === 'object' ? { ...ex.secureFolder } : {}
        if (typeof prevSf.passwordHash === 'string' && prevSf.passwordHash) {
          const ok = await verifySecureFolderPassword(body.securePassword ?? body.currentPassword, prevSf)
          if (!ok) throw new Error('Enter the current Secure Folder password to change it.')
        }
        ex.secureFolder = {
          ...prevSf,
          passwordHash: await hashPassword(newPassword),
          updatedAt: now,
          updatedBy: scope.displayName,
        }
        responseExtra.secureFolder = sanitizeSecureFolder(ex.secureFolder)
      } else if (action === 'mark-notice-read') {
        const currentIds = Array.isArray(ex.readNoticeIds?.[scope.loginId]) ? [...(ex.readNoticeIds![scope.loginId] as string[])] : []
        const seen = new Set(currentIds.filter((v) => typeof v === 'string'))
        if (body.all === true) {
          const noticesList = Array.isArray(data.notices) ? (data.notices as Rec[]) : []
          for (const n of noticesList) {
            const nid = text(n.id, 120)
            if (nid) seen.add(nid)
          }
        }
        if (typeof body.noticeId === 'string' && body.noticeId.trim()) {
          seen.add(body.noticeId.trim().slice(0, 120))
        }
        if (Array.isArray(body.noticeIds)) {
          for (const rawId of body.noticeIds.slice(0, 200)) {
            if (typeof rawId === 'string' && rawId.trim()) seen.add(rawId.trim().slice(0, 120))
          }
        }
        const nextIds = [...seen].slice(-500)
        ex.readNoticeIds = { ...(ex.readNoticeIds || {}), [scope.loginId]: nextIds }
        responseExtra.myReadNoticeIds = nextIds
      } else if (action === 'update-own-photo' && ['student', 'teacher', 'principal', 'accountant', 'librarian'].includes(role)) {
        const clear = body.clear === true
        const raw = clear ? '' : validPhotoUrl(body.photoUrl)
        if (!clear && !raw) throw new Error('Choose a photo to upload.')
        if (role === 'principal') {
          ex.principalPhotoUrl = raw
          responseExtra.photoUrl = raw
        } else if (role === 'student') {
          const targetStu = studentProfile(scope.loginId)
          if (!targetStu) throw new Error('Student profile not found.')
          targetStu.photoUrl = raw
          targetStu.updatedAt = now
          responseExtra.photoUrl = raw
          await tx.update(portalSchoolData).set({ data: { ...data, students, extras: ex }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
          return
        } else {
          const prevSp = ex.staffProfiles?.[scope.loginId] && typeof ex.staffProfiles[scope.loginId] === 'object'
            ? { ...ex.staffProfiles[scope.loginId] }
            : {}
          ex.staffProfiles = { ...(ex.staffProfiles || {}), [scope.loginId]: { ...prevSp, photoUrl: raw } }
          if (role === 'teacher') {
            const ownTeacher = teachersList.find((t) => t.id === scope.loginId)
            if (ownTeacher) ownTeacher.photoUrl = raw
          }
          responseExtra.photoUrl = raw
        }
      } else if (action === 'save-school-location' && (role === 'principal' || role === 'accountant')) {
        const ok = await verifySecureFolderPassword(body.securePassword, ex.secureFolder)
        if (!ok) throw new Error('Enter the valid Secure Folder password to save school location.')
        const lat = Number(body.lat)
        const lng = Number(body.lng)
        const radiusMeters = Math.round(Number(body.radiusMeters ?? 200))
        if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
          throw new Error('Select a valid latitude and longitude on the map.')
        }
        if (!Number.isFinite(radiusMeters) || radiusMeters < 30 || radiusMeters > 5000) {
          throw new Error('Campus attendance radius must be between 30 and 5000 meters.')
        }
        ex.schoolLocation = {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          radiusMeters,
          address: text(body.address, 300),
          placeId: text(body.placeId, 160),
          updatedAt: now,
          updatedBy: scope.displayName,
        }
        responseExtra.schoolLocation = ex.schoolLocation
      } else if (action === 'verify-staff-location-attendance' && (role === 'teacher' || role === 'accountant' || role === 'librarian')) {
        const loc = ex.schoolLocation
        const sLat = Number(loc?.lat)
        const sLng = Number(loc?.lng)
        const radiusMeters = Math.max(30, Math.min(5000, Math.round(Number(loc?.radiusMeters ?? 200) || 200)))
        if (!loc || !Number.isFinite(sLat) || !Number.isFinite(sLng)) {
          throw new Error('School campus location has not been set by the Principal or Accountant yet.')
        }
        const lat = Number(body.lat)
        const lng = Number(body.lng)
        if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
          throw new Error('Valid GPS coordinates are required to verify attendance.')
        }
        const rawClientDate = text(body.clientDate, 10)
        let dateStr = now.slice(0, 10)
        if (validDate(rawClientDate)) {
          const diffMs = Math.abs(Date.parse(`${rawClientDate}T12:00:00Z`) - Date.now())
          if (diffMs <= 36 * 60 * 60 * 1000) dateStr = rawClientDate
        }
        const distanceMeters = Math.round(haversineMeters(lat, lng, sLat, sLng))
        const insideCampus = distanceMeters <= radiusMeters
        const status = insideCampus ? 'present' : 'absent'
        const accuracyRaw = Number(body.accuracy)
        const record: Rec = {
          status,
          distanceMeters,
          radiusMeters,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          accuracy: Number.isFinite(accuracyRaw) && accuracyRaw >= 0 ? Math.round(accuracyRaw) : undefined,
          checkedAt: now,
          method: 'gps',
        }
        const prevMap = ex.staffAttendance && typeof ex.staffAttendance === 'object' ? { ...ex.staffAttendance } : {}
        const userMap = prevMap[scope.loginId] && typeof prevMap[scope.loginId] === 'object' ? { ...prevMap[scope.loginId] } : {}
        userMap[dateStr] = record
        prevMap[scope.loginId] = userMap
        ex.staffAttendance = prevMap
        responseExtra.attendance = { ...record, dateStr, insideCampus }
        if (role === 'teacher') {
          const teachersArr = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
          const myTeacher = teachersArr.find((t) => t.id === scope.loginId)
          if (myTeacher) {
            const sa = myTeacher.selfAttendance && typeof myTeacher.selfAttendance === 'object' ? { ...(myTeacher.selfAttendance as Rec) } : {}
            sa[dateStr] = status
            myTeacher.selfAttendance = sa
          }
          await tx.update(portalSchoolData).set({ data: { ...data, teachers: teachersArr, extras: ex }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
          return
        }
      } else if (action === 'set-staff-attendance-status' && (role === 'principal' || role === 'accountant')) {
        const targetId = text(body.targetId, 120)
        const nextStatus = text(body.status, 20)
        if (!targetId) throw new Error('Select a staff member.')
        if (nextStatus !== 'present' && nextStatus !== 'absent') throw new Error('Choose Present or Absent.')
        const rawDate = text(body.dateStr, 10)
        const dateStr = validDate(rawDate) ? rawDate : now.slice(0, 10)
        const teachersArr = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
        const matchedTeacher = teachersArr.find((t) => t.id === targetId)
        if (!matchedTeacher) {
          const [acct] = await tx
            .select({ loginId: portalAccounts.loginId, role: portalAccounts.role })
            .from(portalAccounts)
            .where(and(eq(portalAccounts.schoolId, schoolId), eq(portalAccounts.loginId, targetId), eq(portalAccounts.active, true)))
            .limit(1)
          if (!acct || !['teacher', 'accountant', 'librarian'].includes(acct.role)) {
            throw new Error('Staff member not found in this school.')
          }
        }
        const prevMap = ex.staffAttendance && typeof ex.staffAttendance === 'object' ? { ...ex.staffAttendance } : {}
        const userMap = prevMap[targetId] && typeof prevMap[targetId] === 'object' ? { ...prevMap[targetId] } : {}
        const prevRec = userMap[dateStr] && typeof userMap[dateStr] === 'object' ? (userMap[dateStr] as Rec) : {}
        const record: Rec = {
          ...prevRec,
          status: nextStatus,
          method: 'manual',
          checkedAt: now,
          updatedBy: scope.displayName,
          updatedByRole: role,
        }
        userMap[dateStr] = record
        prevMap[targetId] = userMap
        ex.staffAttendance = prevMap
        responseExtra.staffId = targetId
        responseExtra.dateStr = dateStr
        responseExtra.attendance = record
        if (matchedTeacher) {
          const sa = matchedTeacher.selfAttendance && typeof matchedTeacher.selfAttendance === 'object'
            ? { ...(matchedTeacher.selfAttendance as Rec) }
            : {}
          sa[dateStr] = nextStatus
          matchedTeacher.selfAttendance = sa
          await tx.update(portalSchoolData).set({ data: { ...data, teachers: teachersArr, extras: ex }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
          return
        }
      } else if (action === 'submit-homework-photos' && role === 'student') {
        const title = text(body.title, 160)
        const subject = text(body.subject, 100)
        const assignmentId = text(body.assignmentId, 120)
        const notes = text(body.notes, 500)
        if (!title) throw new Error('Enter a homework name / title.')
        if (!subject) throw new Error('Select or enter a subject.')
        const rawPhotos = Array.isArray(body.photos) ? (body.photos as Rec[]) : []
        if (rawPhotos.length < 1) throw new Error('Attach at least one homework photo.')
        if (rawPhotos.length > 5) throw new Error('Attach up to 5 homework photos at a time for a subject.')
        const photos = rawPhotos.map((photo) => {
          const url = text(photo.url, 300)
          if (!url || !fileUrl(url)) throw new Error('Upload valid homework photos (PNG or JPG).')
          return { url, name: text(photo.name, 140) || 'homework-photo.jpg' }
        })
        const studentsArr = Array.isArray(data.students) ? (data.students as Rec[]) : []
        const me = studentsArr.find((s) => s.adm === scope.loginId || s.id === scope.loginId)
        const classId = text(me?.classId || scope.classId, 120)
        if (!classId) throw new Error('Your student class is not assigned.')
        const classesArr = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const clsObj = classesArr.find((c) => c.id === classId)
        const className = clsObj
          ? `${text(clsObj.name, 80)}${clsObj.section ? ` (${text(clsObj.section, 40)})` : ''}`
          : text(me?.studentClass, 100)
        const submission: Rec = {
          id: `HWS-${randomUUID().slice(0, 10)}`,
          studentAdm: scope.loginId,
          studentName: text(me?.name || scope.displayName, 140) || scope.loginId,
          classId,
          className,
          title,
          subject,
          assignmentId,
          photos,
          photoCount: photos.length,
          pdfUrl: photos[0].url,
          pdfName: photos[0].name,
          notes,
          submittedAt: now,
          status: 'submitted',
          marks: null,
          maxMarks: null,
          feedback: '',
          evaluatedBy: '',
          evaluatedByRole: '',
          evaluatedAt: '',
        }
        const list = Array.isArray(ex.homeworkSubmissions) ? [...ex.homeworkSubmissions] : []
        list.unshift(submission)
        ex.homeworkSubmissions = list.slice(0, 1000)
        ex.notifications = [
          {
            id: randomUUID(),
            targetRole: 'teacher',
            classId,
            title: `Homework Submitted: ${title}`,
            body: `${submission.studentName} (${className}) submitted ${subject} homework (${photos.length} photo${photos.length === 1 ? '' : 's'}).`,
            date: now.slice(0, 10),
            read: false,
          },
          ...ex.notifications,
        ].slice(0, 120)
        responseExtra.submission = submission
      } else if (action === 'submit-homework-pdf' && role === 'student') {
        const title = text(body.title, 160)
        const subject = text(body.subject, 100)
        const pdfUrl = text(body.pdfUrl, 300)
        const pdfName = text(body.pdfName, 140) || `${title}.pdf`
        const assignmentId = text(body.assignmentId, 120)
        const notes = text(body.notes, 500)
        if (!title) throw new Error('Enter a homework name / title.')
        if (!subject) throw new Error('Select or enter a subject.')
        if (!pdfUrl || !fileUrl(pdfUrl)) throw new Error('Upload a valid homework PDF file.')
        const studentsArr = Array.isArray(data.students) ? (data.students as Rec[]) : []
        const me = studentsArr.find((s) => s.adm === scope.loginId || s.id === scope.loginId)
        const classId = text(me?.classId || scope.classId, 120)
        if (!classId) throw new Error('Your student class is not assigned.')
        const classesArr = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
        const clsObj = classesArr.find((c) => c.id === classId)
        const className = clsObj
          ? `${text(clsObj.name, 80)}${clsObj.section ? ` (${text(clsObj.section, 40)})` : ''}`
          : text(me?.studentClass, 100)
        const submission: Rec = {
          id: `HWS-${randomUUID().slice(0, 10)}`,
          studentAdm: scope.loginId,
          studentName: text(me?.name || scope.displayName, 140) || scope.loginId,
          classId,
          className,
          title,
          subject,
          assignmentId,
          pdfUrl,
          pdfName,
          notes,
          submittedAt: now,
          status: 'submitted',
          marks: null,
          maxMarks: null,
          feedback: '',
          evaluatedBy: '',
          evaluatedByRole: '',
          evaluatedAt: '',
        }
        const list = Array.isArray(ex.homeworkSubmissions) ? [...ex.homeworkSubmissions] : []
        list.unshift(submission)
        ex.homeworkSubmissions = list.slice(0, 1000)
        ex.notifications = [
          {
            id: randomUUID(),
            targetRole: 'teacher',
            classId,
            title: `Homework Submitted: ${title}`,
            body: `${submission.studentName} (${className}) submitted ${subject} homework PDF.`,
            date: now.slice(0, 10),
            read: false,
          },
          ...ex.notifications,
        ].slice(0, 120)
        responseExtra.submission = submission
      } else if (action === 'delete-homework-submission' && ['student', 'teacher', 'principal', 'accountant'].includes(role)) {
        const subId = text(body.submissionId, 120)
        if (!subId) throw new Error('Submission ID required.')
        const list = Array.isArray(ex.homeworkSubmissions) ? [...ex.homeworkSubmissions] : []
        const target = list.find((item) => item.id === subId)
        if (!target) throw new Error('Homework submission not found.')
        if (role === 'student') {
          if (target.studentAdm !== scope.loginId) throw new Error('You can only delete your own homework submissions.')
          if (target.status === 'evaluated') throw new Error('Evaluated homework submissions cannot be deleted.')
        }
        ex.homeworkSubmissions = list.filter((item) => item.id !== subId)
        responseExtra.deletedId = subId
      } else if (action === 'evaluate-homework-submission' && ['teacher', 'principal', 'accountant'].includes(role)) {
        const subId = text(body.submissionId, 120)
        const marks = Number(body.marks)
        const maxMarks = Number(body.maxMarks ?? 20)
        const feedback = text(body.feedback, 600)
        if (!subId) throw new Error('Select a homework submission to evaluate.')
        if (!Number.isFinite(maxMarks) || maxMarks <= 0 || maxMarks > 1000) throw new Error('Enter valid maximum marks (1–1000).')
        if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) throw new Error(`Marks obtained must be between 0 and ${maxMarks}.`)
        const list = Array.isArray(ex.homeworkSubmissions) ? [...ex.homeworkSubmissions] : []
        const idx = list.findIndex((item) => item.id === subId)
        if (idx < 0) throw new Error('Homework submission not found.')
        const updated: Rec = {
          ...list[idx],
          status: 'evaluated',
          marks: Number(marks.toFixed(2)),
          maxMarks: Number(maxMarks.toFixed(2)),
          feedback,
          evaluatedBy: scope.displayName,
          evaluatedByRole: role,
          evaluatedAt: now,
        }
        list[idx] = updated
        ex.homeworkSubmissions = list
        ex.notifications = [
          {
            id: randomUUID(),
            studentAdm: String(updated.studentAdm || ''),
            title: `Homework Evaluated: ${String(updated.title || 'Homework')}`,
            body: `You scored ${updated.marks}/${updated.maxMarks} in ${String(updated.subject || 'Homework')} (checked by ${scope.displayName}).`,
            date: now.slice(0, 10),
            read: false,
          },
          ...ex.notifications,
        ].slice(0, 120)
        responseExtra.submission = updated
      } else if (action === 'save-result-template' && (role === 'principal' || role === 'accountant')) {
        const name = text(body.name, 80)
        if (!name) throw new Error('Enter a template name.')
        const config = sanitizeResultTemplateConfig(body.config)
        const id = text(body.id, 120) || `tpl-${randomUUID().slice(0, 8)}`
        const list = Array.isArray(ex.resultTemplates) ? [...ex.resultTemplates] : []
        const idx = list.findIndex((t) => t.id === id)
        const tpl: Rec = { id, name, config, updatedAt: now, updatedBy: scope.displayName }
        if (idx >= 0) list[idx] = tpl
        else {
          if (list.length >= 30) throw new Error('Maximum 30 result templates allowed.')
          list.unshift(tpl)
        }
        ex.resultTemplates = list
        if (body.setActive === true) ex.activeResultTemplateId = id
        responseExtra.template = tpl
        responseExtra.activeResultTemplateId = ex.activeResultTemplateId
      } else if (action === 'delete-result-template' && (role === 'principal' || role === 'accountant')) {
        const id = text(body.id, 120)
        if (!id || id === 'default') throw new Error('The built-in default template cannot be deleted.')
        ex.resultTemplates = (ex.resultTemplates || []).filter((t) => t.id !== id)
        if (ex.activeResultTemplateId === id) ex.activeResultTemplateId = 'default'
        responseExtra.activeResultTemplateId = ex.activeResultTemplateId
      } else if (action === 'set-active-result-template' && (role === 'principal' || role === 'accountant')) {
        const id = text(body.id, 120) || 'default'
        if (id !== 'default' && !(ex.resultTemplates || []).some((t) => t.id === id)) {
          throw new Error('Selected template was not found.')
        }
        ex.activeResultTemplateId = id
        responseExtra.activeResultTemplateId = id
      } else if (action === 'set-gender') {
        const gender = text(body.gender, 10)
        if (!['male', 'female'].includes(gender)) throw new Error('Choose male or female.')
        const target = text(body.loginId, 120) || scope.loginId
        if (target !== scope.loginId && role !== 'principal') throw new Error('You can only set your own character.')
        ex.genders[target] = gender
      } else if (action === 'save-expense' && role === 'principal') {
        const builtinExpenseCategories = ['salaries', 'electricity', 'events']
        const expenseItems = ex.expenses || []
        const expenseCategories = ex.expenseCategories || []
        const expenseId = text(body.id, 120)
        const categoryId = text(body.categoryId, 80)
        const month = text(body.month, 7)
        const title = text(body.title, 120)
        const note = text(body.note, 500)
        const amount = Math.round(Number(body.amount) * 100) / 100
        const validCategoryIds = [...builtinExpenseCategories, ...expenseCategories.map((c) => text(c.id, 120))]
        if (!validCategoryIds.includes(categoryId)) throw new Error('Choose a valid expense category.')
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Choose a valid expense month.')
        if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000) throw new Error('Enter an expense amount greater than zero.')
        if (!title) throw new Error('Enter a short description for this expense.')
        const existing = expenseId ? expenseItems.find((item) => item.id === expenseId) : null
        if (expenseId && !existing) throw new Error('Expense entry not found.')
        if (existing) {
          Object.assign(existing, {
            categoryId,
            month,
            amount,
            title,
            note,
            updatedBy: scope.displayName,
            updatedAt: now,
          })
        } else {
          expenseItems.unshift({
            id: randomUUID(),
            categoryId,
            month,
            amount,
            title,
            note,
            createdBy: scope.displayName,
            createdByRole: role,
            createdAt: now,
            updatedAt: now,
          })
          if (expenseItems.length > 5000) expenseItems.length = 5000
          ex.expenses = expenseItems
        }
      } else if (action === 'delete-expense' && role === 'principal') {
        const expenseId = text(body.id, 120)
        const expenseItems = ex.expenses || []
        const nextExpenses = expenseItems.filter((item) => item.id !== expenseId)
        if (nextExpenses.length === expenseItems.length) throw new Error('Expense entry not found.')
        ex.expenses = nextExpenses
      } else if (action === 'save-expense-category' && role === 'principal') {
        const name = text(body.name, 40)
        if (name.length < 2) throw new Error('Enter a category name with at least 2 characters.')
        const expenseCategories = ex.expenseCategories || []
        const lower = name.toLowerCase()
        const builtinNames = ['salaries paid', 'electricity', 'events']
        const duplicate = builtinNames.includes(lower) || expenseCategories.some((c) => text(c.name, 40).toLowerCase() === lower)
        if (duplicate) throw new Error('A category with this name already exists.')
        if (expenseCategories.length >= 30) throw new Error('You can add up to 30 custom categories.')
        expenseCategories.push({
          id: randomUUID(),
          name,
          createdBy: scope.displayName,
          createdAt: now,
        })
        ex.expenseCategories = expenseCategories
      } else if (action === 'delete-expense-category' && role === 'principal') {
        const categoryId = text(body.id, 120)
        const expenseCategories = ex.expenseCategories || []
        const target = expenseCategories.find((c) => c.id === categoryId)
        if (!target) throw new Error('Category not found.')
        if ((ex.expenses || []).some((item) => item.categoryId === categoryId)) {
          throw new Error('This category still has expense entries. Delete those entries first.')
        }
        ex.expenseCategories = expenseCategories.filter((c) => c.id !== categoryId)
      } else if (action === 'save-quick-access') {
        const dashboardRole = text(body.dashboardRole, 20)
        const allowedDashboards = ['student', 'teacher', 'principal', 'accountant', 'librarian']
        if (!allowedDashboards.includes(dashboardRole)) throw new Error('Choose a valid dashboard for quick access.')
        if (dashboardRole !== role && role !== 'principal') throw new Error('You can only edit your own dashboard shortcuts.')
        const rawItems = Array.isArray(body.items) ? body.items.slice(0, 40) : []
        const seen = new Set<string>()
        const items: Rec[] = []
        for (const raw of rawItems) {
          if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue
          const item = raw as Rec
          const id = text(item.id, 40).replace(/[^a-zA-Z0-9-]/g, '')
          if (!id || seen.has(id)) continue
          seen.add(id)
          items.push({ id, visible: item.visible !== false })
        }
        if (!items.length) throw new Error('Keep at least one quick access button.')
        const userKey = `${scope.role}:${scope.loginId}`
        const layouts: Record<string, Record<string, Rec[]>> = {}
        if (ex.quickAccessLayouts && typeof ex.quickAccessLayouts === 'object' && !Array.isArray(ex.quickAccessLayouts)) {
          for (const [key, value] of Object.entries(ex.quickAccessLayouts)) {
            if (value && typeof value === 'object' && !Array.isArray(value)) layouts[key] = value as Record<string, Rec[]>
          }
        }
        const own = { ...(layouts[userKey] || {}), [dashboardRole]: items }
        layouts[userKey] = own
        ex.quickAccessLayouts = layouts
        responseExtra.myQuickAccess = own
      } else {
        throw new Error('Action is not permitted.')
      }
      await tx.update(portalSchoolData).set({ data: { ...data, extras: ex }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
    })
    return NextResponse.json({ saved: true, ...responseExtra })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to save.' }, { status: 400 })
  }
}

export const GET = guard(handleGET)
export const POST = guard(handlePOST)
