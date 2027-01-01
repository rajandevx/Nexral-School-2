import { guard } from '@/lib/api-guard'
import { randomInt, randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalAccounts, portalSchoolData } from '@/lib/db/schema'
import { getPortalSession, hashPassword } from '@/lib/portal-auth'
import { getCachedSchoolById, getCachedSchoolData } from '@/lib/cache/portal-cache'
import { cleanTextOnly, extractStudentFromPhoto, type AvailableClassOption } from '@/lib/gemini-p2a'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

type Rec = Record<string, unknown>
const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const PASS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'

const text = (v: unknown, max = 160) =>
  typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v).trim().slice(0, max) : ''

function generatePassword(len = 8): string {
  let out = ''
  for (let i = 0; i < len; i++) out += PASS_ALPHABET[randomInt(0, PASS_ALPHABET.length)]
  return out
}

function detectImageMime(bytes: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png'
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }
  return null
}

function safePhotoUrl(v: unknown): string {
  const s = text(v, 350)
  if (!s) return ''
  if (s.startsWith('/api/portal-files?id=')) return s
  try {
    const u = new URL(s)
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString()
  } catch {
    return ''
  }
  return ''
}

function istDateString(): string {
  return new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10)
}

function feeScheduleMonths(doj: unknown): string[] {
  const source = typeof doj === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(doj) ? doj.slice(0, 7) : new Date().toISOString().slice(0, 7)
  const [year, month] = source.split('-').map(Number)
  const start = new Date(year, month - 1, 1)
  return Array.from({ length: 12 }, (_, index) => {
    const d = new Date(start.getFullYear(), start.getMonth() + index, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
}

function syncStudentFeeSummary(student: Rec, fees: Rec[]) {
  const adm = String(student.adm ?? student.id ?? '')
  if (!adm) return
  const now = new Date()
  const currMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const ownFees = fees.filter((f) => f.studentAdm === adm)
  if (!ownFees.length) return
  const unpaid = ownFees.filter((f) => !f.paid)
  const paid = ownFees.filter((f) => f.paid)
  const totalPending = unpaid.reduce((sum, f) => sum + (Number(f.amount) || 0), 0)
  const currPending = unpaid.filter((f) => !f.month || f.month === currMonth).reduce((sum, f) => sum + (Number(f.amount) || 0), 0)
  const paidTotal = paid.reduce((sum, f) => sum + (Number(f.amount) || 0), 0)
  student.dueAmount = `INR ${totalPending.toLocaleString('en-IN')}.00`
  student.currentMonthDue = `INR ${currPending.toLocaleString('en-IN')}.00`
  student.paidAmount = paidTotal
  student.lastFeeSync =
    totalPending === 0 && paidTotal > 0
      ? 'All fees paid'
      : currPending === 0 && totalPending > 0
        ? 'Current month paid'
        : totalPending > 0
          ? `INR ${totalPending.toLocaleString('en-IN')} pending`
          : 'Synced'
}

function generateUniqueAdm(takenLower: Set<string>): string {
  for (let i = 0; i < 40; i++) {
    const cand = String(randomInt(1000, 99999))
    if (!takenLower.has(cand.toLowerCase())) return cand
  }
  return `S${Date.now().toString().slice(-6)}`
}

async function getAuthorizedContext() {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword || !current.account.schoolId) return null
  if (!['principal', 'accountant'].includes(current.account.role)) return null
  const school = await getCachedSchoolById(current.account.schoolId)
  if (!school || school.status !== 'approved') return null
  return { account: current.account, school }
}

async function handlePOST(request: Request) {
  const ctx = await getAuthorizedContext()
  if (!ctx) {
    return NextResponse.json({ error: 'Only an active Principal or Accountant can use Quick Add (P2A).' }, { status: 403 })
  }
  const { account, school } = ctx
  const schoolId = school.schoolId
  const contentType = request.headers.get('content-type') || ''

  // Advisory profile check from cache; the commit transaction re-verifies authoritatively.
  const cachedRow = await getCachedSchoolData(schoolId)
  const initialData = (cachedRow?.data ?? {}) as Rec
  if (account.role === 'accountant') {
    const extrasObj = initialData.extras && typeof initialData.extras === 'object' ? (initialData.extras as Rec) : {}
    const staffProfiles = extrasObj.staffProfiles && typeof extrasObj.staffProfiles === 'object'
      ? (extrasObj.staffProfiles as Record<string, Rec>)
      : {}
    if (staffProfiles[account.loginId]?.locked) {
      return NextResponse.json({ error: 'Your profile is locked by the Principal.' }, { status: 403 })
    }
  }

  // Step 1: Analyze photo via Gemini Vision
  if (contentType.includes('multipart/form-data')) {
    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return NextResponse.json({ error: 'Invalid photo upload.' }, { status: 400 })
    }
    const file = formData.get('photo') ?? formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Please capture or upload a student photo/document image.' }, { status: 400 })
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Photo must be non-empty and under 4 MB.' }, { status: 400 })
    }

    const bytes = Buffer.from(await file.arrayBuffer())
    const mimeType = detectImageMime(bytes)
    if (!mimeType) {
      return NextResponse.json({ error: 'Only PNG, JPG/JPEG, or WEBP image files are supported.' }, { status: 400 })
    }

    const classesArr = Array.isArray(initialData.classes) ? (initialData.classes as Rec[]) : []
    const studentsArr = Array.isArray(initialData.students) ? (initialData.students as Rec[]) : []
    const availableClasses: AvailableClassOption[] = classesArr.map((c) => ({
      id: text(c.id, 120),
      name: text(c.name, 100),
      section: text(c.section, 40),
      academicSession: text(c.academicSession, 60),
    }))

    const defaultClassId = text(formData.get('defaultClassId'), 120)
    const extractionPromise = extractStudentFromPhoto({
      imageBase64: bytes.toString('base64'),
      mimeType,
      availableClasses,
      defaultClassId,
    }).then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error }),
    )

    const existingAccounts = await db
      .select({ loginId: portalAccounts.loginId })
      .from(portalAccounts)
      .where(eq(portalAccounts.schoolId, schoolId))
    const takenLower = new Set(existingAccounts.map((a) => a.loginId.toLowerCase()))
    studentsArr.forEach((s) => {
      const a = text(s.adm ?? s.id, 60)
      if (a) takenLower.add(a.toLowerCase())
    })

    const extraction = await extractionPromise
    if (!extraction.ok) {
      const msg = extraction.error instanceof Error ? extraction.error.message : 'Unable to analyze this photo.'
      const status = /not configured/i.test(msg) ? 503 : 502
      return NextResponse.json({ error: msg }, { status, headers: { 'Cache-Control': 'no-store' } })
    }
    const extracted = extraction.value

    const targetClassId = extracted.matchedClassId || defaultClassId || availableClasses[0]?.id || ''
    const classStudentCount = studentsArr.filter((s) => s.classId === targetClassId).length
    const suggestedAdm = extracted.adm && !takenLower.has(extracted.adm.toLowerCase())
      ? extracted.adm
      : generateUniqueAdm(takenLower)
    const suggestedRollNo = extracted.rollNo || String(classStudentCount + 1).padStart(2, '0')
    const suggestedPassword = generatePassword(8)

    return NextResponse.json(
      {
        extracted: {
          ...extracted,
          matchedClassId: targetClassId,
          adm: suggestedAdm,
          rollNo: suggestedRollNo,
        },
        suggestedAdm,
        suggestedRollNo,
        suggestedPassword,
        today: istDateString(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  // Step 2: Commit reviewed student form atomically to database
  let body: Rec
  try {
    body = (await request.json()) as Rec
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  if (body.action !== 'commit') {
    return NextResponse.json({ error: 'Unsupported Quick Add (P2A) action.' }, { status: 400 })
  }

  const name = cleanTextOnly(body.name, 140)
  const classId = text(body.classId, 120)
  if (!name) return NextResponse.json({ error: 'Student Name is compulsory.' }, { status: 400 })
  if (!classId) return NextResponse.json({ error: 'Class selection is compulsory.' }, { status: 400 })

  const rollNo = text(body.rollNo, 40)
  const fatherName = cleanTextOnly(body.fatherName, 140)
  const motherName = cleanTextOnly(body.motherName, 140)
  const genderRaw = text(body.gender, 20).toLowerCase()
  const gender = ['male', 'female', 'other'].includes(genderRaw) ? genderRaw : ''
  const bloodGroup = text(body.bloodGroup, 20).toUpperCase()
  const dob = text(body.dob, 20)
  const doj = /^\d{4}-\d{2}-\d{2}$/.test(text(body.doj, 20)) ? text(body.doj, 20) : istDateString()
  const rawPhone = text(body.phone, 40)
  if (rawPhone && /[a-zA-Z]/.test(rawPhone)) {
    return NextResponse.json({ error: 'Phone number must contain only numbers.' }, { status: 400 })
  }
  const phoneDigits = rawPhone.replace(/\D/g, '')
  if (rawPhone && (phoneDigits.length < 7 || phoneDigits.length > 15)) {
    return NextResponse.json({ error: 'Phone number must be 7 to 15 digits.' }, { status: 400 })
  }
  const phone = phoneDigits.length === 12 && phoneDigits.startsWith('91') && /^[6-9]/.test(phoneDigits.slice(2))
    ? phoneDigits.slice(2)
    : phoneDigits
  const emailInput = text(body.email, 160).toLowerCase()
  if (emailInput && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailInput)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }
  const address = text(body.address, 320)
  const vanAssigned = text(body.vanAssigned, 140)
  const photoUrlInput = safePhotoUrl(body.photoUrl)
  const passwordInput = typeof body.password === 'string' ? body.password.trim() : ''
  const password = passwordInput.length >= 4 && passwordInput.length <= 256 ? passwordInput : generatePassword(8)
  const requestedAdm = text(body.adm, 60)
  const passwordHash = await hashPassword(password)

  try {
    const result = await db.transaction(async (tx) => {
      const [stored] = await tx
        .select()
        .from(portalSchoolData)
        .where(eq(portalSchoolData.schoolId, schoolId))
        .for('update')
      const data = (stored?.data ?? {}) as Rec
      if (account.role === 'accountant') {
        const staffProfiles = data.extras && typeof data.extras === 'object'
          ? ((data.extras as Rec).staffProfiles as Record<string, Rec> | undefined)
          : undefined
        if (staffProfiles?.[account.loginId]?.locked) {
          throw new Error('Your profile is locked by the Principal.')
        }
      }
      const classes = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
      const teachers = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
      const students = Array.isArray(data.students) ? [...(data.students as Rec[])] : []
      const services = data.services && typeof data.services === 'object' ? { ...(data.services as Rec) } : {}
      const fees = Array.isArray(services.fees) ? [...(services.fees as Rec[])] : []
      const extras = data.extras && typeof data.extras === 'object' ? { ...(data.extras as Rec) } : {}
      let notifications = Array.isArray(extras.notifications) ? [...(extras.notifications as Rec[])] : []
      const existingSf = extras.secureFolder && typeof extras.secureFolder === 'object' ? { ...(extras.secureFolder as Rec) } : {}

      const cls = classes.find((c) => c.id === classId)
      if (!cls) throw new Error('Selected class was not found in this school.')
      const clsLabel = `${text(cls.name, 80)}${cls.section ? ` (${text(cls.section, 40)})` : ''}`

      const existingAccounts = await tx
        .select({ loginId: portalAccounts.loginId })
        .from(portalAccounts)
        .where(eq(portalAccounts.schoolId, schoolId))
      const takenLower = new Set(existingAccounts.map((a) => a.loginId.toLowerCase()))
      students.forEach((s) => {
        const a = text(s.adm ?? s.id, 60)
        if (a) takenLower.add(a.toLowerCase())
      })

      const adm = requestedAdm || generateUniqueAdm(takenLower)
      if (takenLower.has(adm.toLowerCase())) {
        throw new Error(`Admission Number "${adm}" is already in use in this school.`)
      }

      const initials =
        name
          .split(/\s+/)
          .filter(Boolean)
          .map((p) => p[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || 'ST'

      const classSubjects = Array.isArray(cls.subjects) ? (cls.subjects as Rec[]) : []
      const subjectAttendance: Record<string, Record<string, string>> = { DAILY: {} }
      classSubjects.forEach((sub) => {
        const code = text(sub.code, 40)
        if (code) subjectAttendance[code] = {}
      })

      const nowIso = new Date().toISOString()
      const photoUrl = photoUrlInput || `https://placehold.co/160x160/79A854/ffffff?text=${encodeURIComponent(initials)}`

      const studentProfile: Rec = {
        adm,
        id: adm,
        schoolId,
        classId,
        name,
        rollNo: rollNo || String(students.filter((s) => s.classId === classId).length + 1).padStart(2, '0'),
        studentClass: text(cls.name, 100),
        fatherName,
        motherName,
        gender,
        bloodGroup,
        dob,
        doj,
        createdAt: nowIso,
        phone,
        email: emailInput || `${adm}@student.edu.in`,
        address,
        vanAssigned,
        averageAttendance: '',
        averageMarks: '',
        initials,
        photoUrl,
        dueAmount: 'INR 0.00',
        lastFeeSync: 'Enrolled Today',
        subjectAttendance,
        exams: [],
        receipts: [],
      }

      // Sync class base fees if configured
      const baseFeesAll = existingSf.baseFees && typeof existingSf.baseFees === 'object' ? (existingSf.baseFees as Record<string, unknown>) : {}
      const rawClassFees = Array.isArray(baseFeesAll[classId]) ? (baseFeesAll[classId] as Rec[]) : []
      const classBaseFees = rawClassFees
        .map((item) => ({ category: text(item.category, 80), amount: Number(item.amount) || 0 }))
        .filter((item) => item.category && item.amount > 0)

      if (classBaseFees.length) {
        feeScheduleMonths(doj).forEach((month, monthIdx) => {
          classBaseFees.forEach((item) => {
            if (monthIdx > 0 && /admission/i.test(item.category)) return
            fees.push({
              id: randomUUID(),
              studentAdm: adm,
              month,
              label: item.category,
              category: item.category,
              amount: item.amount,
              paid: false,
              baseFeeClassId: classId,
              baseFeeKey: item.category.toLowerCase(),
            })
          })
        })
        syncStudentFeeSummary(studentProfile, fees)
      }

      // Create auth account
      await tx.insert(portalAccounts).values({
        id: randomUUID(),
        loginId: adm,
        displayName: name,
        role: 'student',
        schoolId,
        managerLoginId: null,
        createdByLogin: account.loginId,
        passwordHash,
        active: true,
        mustChangePassword: false,
      })

      // Record password in Secure Folder map
      const existingPasswords =
        existingSf.userPasswords && typeof existingSf.userPasswords === 'object' && !Array.isArray(existingSf.userPasswords)
          ? { ...(existingSf.userPasswords as Record<string, string>) }
          : {}
      existingPasswords[adm.toLowerCase()] = password
      existingSf.userPasswords = existingPasswords

      // Sync gender & transport if present
      const genders = extras.genders && typeof extras.genders === 'object' ? { ...(extras.genders as Rec) } : {}
      if (gender === 'male' || gender === 'female') genders[adm] = gender

      const transport = extras.transport && typeof extras.transport === 'object' ? { ...(extras.transport as Rec) } : {}
      if (vanAssigned) {
        const drivers = Array.isArray(extras.drivers) ? (extras.drivers as Rec[]) : []
        const matchedDriver = drivers.find(
          (d) =>
            String(d.vanName || '').toLowerCase() === vanAssigned.toLowerCase() ||
            String(d.vehicle || '').toLowerCase() === vanAssigned.toLowerCase(),
        )
        transport[adm] = {
          driverId: matchedDriver ? text(matchedDriver.id, 120) : '',
          vanName: vanAssigned,
        }
      }

      // Notify class teacher
      const classTeacher = teachers.find((t) => t.assignedClassId === classId)
      notifications.unshift({
        id: randomUUID(),
        targetRole: 'teacher',
        teacherId: classTeacher ? text(classTeacher.id, 120) : '',
        classId,
        title: 'New Student Added (P2A)',
        body: `${name} (ADM: ${adm}) enrolled in ${clsLabel}.`,
        date: istDateString(),
        read: false,
        createdAt: nowIso,
      })
      if (notifications.length > 3000) notifications.length = 3000

      students.push(studentProfile)

      await tx
        .update(portalSchoolData)
        .set({
          data: {
            ...data,
            students,
            services: { ...services, fees },
            extras: {
              ...extras,
              secureFolder: existingSf,
              genders,
              transport,
              notifications,
            },
          },
          updatedAt: new Date(),
        })
        .where(and(eq(portalSchoolData.schoolId, schoolId), sql`${portalSchoolData.schoolId} = ${schoolId}`))

      const digits = phone.replace(/\D/g, '')
      const waDigits = digits.length === 10 ? `91${digits}` : digits.length >= 10 && digits.length <= 15 ? digits : ''
      const message = [
        `Welcome to ${school.schoolName}!`,
        `Admission confirmed for ${clsLabel}.`,
        `Student: ${name}`,
        ...(fatherName ? [`Father's Name: ${fatherName}`] : []),
        `Admission No.: ${adm}`,
        `Password: ${password}`,
        `School ID: ${schoolId}`,
      ].join('\n')

      return {
        added: true,
        student: studentProfile,
        adm,
        password,
        classId,
        className: clsLabel,
        message,
        whatsappUrl: waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}` : '',
      }
    })

    return NextResponse.json(result, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to add student.'
    const status = /already in use/i.test(msg) ? 409 : /locked by the Principal/i.test(msg) ? 403 : 400
    return NextResponse.json({ error: msg }, { status, headers: { 'Cache-Control': 'no-store' } })
  }
}

export const POST = guard(handlePOST)
