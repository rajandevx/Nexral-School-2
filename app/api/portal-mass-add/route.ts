import { guard } from '@/lib/api-guard'
import { randomInt, randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { and, eq, sql } from 'drizzle-orm'
import * as XLSX from 'xlsx'
import { db } from '@/lib/db'
import { portalAccounts, portalSchoolData, portalSchools } from '@/lib/db/schema'
import { getPortalSession, hashPassword } from '@/lib/portal-auth'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

type Rec = Record<string, unknown>

const MAX_FILE_BYTES = 4 * 1024 * 1024
const MAX_BATCH_ROWS = 300
const ALLOWED_EXTENSIONS = /\.(xlsx|xls|csv)$/i
const PASS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'

const text = (value: unknown, max = 150) =>
  typeof value === 'string' ? value.trim().slice(0, max) : typeof value === 'number' ? String(value).trim().slice(0, max) : ''

function generateStudentPassword(length = 8): string {
  let out = ''
  for (let i = 0; i < length; i++) {
    out += PASS_ALPHABET[randomInt(0, PASS_ALPHABET.length)]
  }
  return out
}

function normalizePhone(raw: unknown): { formatted: string; waDigits: string; valid: boolean } {
  const rawStr = text(raw, 40)
  if (/[a-zA-Z]/.test(rawStr)) {
    return { formatted: '', waDigits: '', valid: false }
  }
  let digits = rawStr.replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1)
  }
  if (digits.length === 10) {
    return {
      formatted: digits,
      waDigits: `91${digits}`,
      valid: true,
    }
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return {
      formatted: digits.slice(2),
      waDigits: digits,
      valid: true,
    }
  }
  if (digits.length >= 7 && digits.length <= 15) {
    return {
      formatted: digits,
      waDigits: digits,
      valid: true,
    }
  }
  return { formatted: '', waDigits: '', valid: false }
}

function detectColumns(headerRow: string[]) {
  const cols = { adm: -1, name: -1, fatherName: -1, phone: -1 }
  headerRow.forEach((cell, idx) => {
    const label = String(cell || '').trim().toLowerCase().replace(/[^a-z0-9 ]+/g, ' ')
    if (!label) return
    if (cols.adm === -1 && /\b(adm|admission|roll|reg)\b/.test(label)) {
      cols.adm = idx
      return
    }
    if (cols.fatherName === -1 && /\b(father|fathers|guardian|parent)\b/.test(label)) {
      cols.fatherName = idx
      return
    }
    if (cols.phone === -1 && /\b(mobile|mob|phone|whatsapp|contact|tel|cell)\b/.test(label)) {
      cols.phone = idx
      return
    }
    if (cols.name === -1 && /\b(student|name|pupil|learner)\b/.test(label) && !/\b(father|parent|guardian)\b/.test(label)) {
      cols.name = idx
    }
  })
  return cols
}

function feeScheduleMonths(doj: unknown): string[] {
  const source = typeof doj === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(doj) ? doj.slice(0, 7) : new Date().toISOString().slice(0, 7)
  const [year, month] = source.split('-').map(Number)
  const start = new Date(year, month - 1, 1)
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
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
  student.lastFeeSync = totalPending === 0 && paidTotal > 0
    ? 'All fees paid'
    : currPending === 0 && totalPending > 0
      ? 'Current month paid'
      : totalPending > 0
        ? `INR ${totalPending.toLocaleString('en-IN')} pending`
        : 'Synced'
}

function istDateString() {
  return new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10)
}

async function getAuthorizedContext() {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword || !current.account.schoolId) return null
  if (!['principal', 'accountant'].includes(current.account.role)) return null
  const [school] = await db.select().from(portalSchools).where(eq(portalSchools.schoolId, current.account.schoolId)).limit(1)
  if (!school || school.status !== 'approved') return null
  return { account: current.account, school }
}

async function handlePOST(request: Request) {
  const ctx = await getAuthorizedContext()
  if (!ctx) {
    return NextResponse.json({ error: 'Only an active Principal or Accountant can import students.' }, { status: 403 })
  }
  const { account, school } = ctx
  const schoolId = school.schoolId
  const contentType = request.headers.get('content-type') || ''

  if (contentType.includes('multipart/form-data')) {
    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return NextResponse.json({ error: 'Invalid upload payload.' }, { status: 400 })
    }
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Choose an Excel (.xlsx, .xls) or CSV (.csv) file.' }, { status: 400 })
    }
    if (!ALLOWED_EXTENSIONS.test(file.name)) {
      return NextResponse.json({ error: 'Only .xlsx, .xls, and .csv files are supported.' }, { status: 400 })
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: 'File must be smaller than 4 MB and non-empty.' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    let workbook: XLSX.WorkBook
    try {
      workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false })
    } catch {
      return NextResponse.json({ error: 'Could not read that spreadsheet. Verify the file format and try again.' }, { status: 400 })
    }

    const sheetName = workbook.SheetNames[0]
    if (!sheetName || !workbook.Sheets[sheetName]) {
      return NextResponse.json({ error: 'The uploaded workbook contains no sheets.' }, { status: 400 })
    }
    const rawGrid = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
      header: 1,
      raw: false,
      defval: '',
    })
    const nonEmptyRows = rawGrid
      .map((r) => (Array.isArray(r) ? r.map((c) => text(c, 200)) : []))
      .filter((r) => r.some((cell) => cell !== ''))

    if (!nonEmptyRows.length) {
      return NextResponse.json({ error: 'The uploaded sheet is empty.' }, { status: 400 })
    }

    let headerIdx = -1
    let cols = { adm: -1, name: -1, fatherName: -1, phone: -1 }
    for (let i = 0; i < Math.min(5, nonEmptyRows.length); i++) {
      const candidate = detectColumns(nonEmptyRows[i])
      const matchedCount = [candidate.adm, candidate.name, candidate.fatherName, candidate.phone].filter((v) => v >= 0).length
      if (matchedCount >= 3) {
        headerIdx = i
        cols = candidate
        break
      }
    }

    let startIndex = 0
    if (headerIdx >= 0) {
      startIndex = headerIdx + 1
      if (cols.adm < 0) cols.adm = 0
      if (cols.name < 0) cols.name = 1
      if (cols.fatherName < 0) cols.fatherName = 2
      if (cols.phone < 0) cols.phone = 3
    } else if (nonEmptyRows[0].length >= 4 && /\d{8,}/.test(nonEmptyRows[0][3] || '')) {
      cols = { adm: 0, name: 1, fatherName: 2, phone: 3 }
      startIndex = 0
    } else {
      return NextResponse.json({
        error: 'Include columns for Admission No, Student Name, Father Name, and Mobile Number in the first row.',
      }, { status: 400 })
    }

    const existingAccounts = await db
      .select({ loginId: portalAccounts.loginId })
      .from(portalAccounts)
      .where(eq(portalAccounts.schoolId, schoolId))
    const existingSet = new Set(existingAccounts.map((a) => a.loginId.toLowerCase()))
    const seenInFile = new Set<string>()

    const parsedRows: Array<{
      rowNumber: number
      adm: string
      name: string
      fatherName: string
      phone: string
      waDigits: string
      valid: boolean
      reason: string
    }> = []

    const slice = nonEmptyRows.slice(startIndex, startIndex + MAX_BATCH_ROWS)
    for (let idx = 0; idx < slice.length; idx++) {
      const r = slice[idx]
      const adm = text(r[cols.adm], 40).replace(/\s+/g, '')
      const name = text(r[cols.name], 140)
      const fatherName = text(r[cols.fatherName], 140)
      const phoneInfo = normalizePhone(r[cols.phone])

      const reasons: string[] = []
      if (!adm || !/^[a-zA-Z0-9._-]+$/.test(adm)) reasons.push('Invalid admission no.')
      if (!name) reasons.push('Missing student name')
      if (!fatherName) reasons.push('Missing father name')
      if (!phoneInfo.valid) reasons.push('Invalid mobile number (need 10-15 digits)')
      if (adm && existingSet.has(adm.toLowerCase())) reasons.push('Admission no. already exists')
      if (adm && seenInFile.has(adm.toLowerCase())) reasons.push('Duplicate admission no. in file')
      if (adm) seenInFile.add(adm.toLowerCase())

      parsedRows.push({
        rowNumber: startIndex + idx + 1,
        adm,
        name,
        fatherName,
        phone: phoneInfo.formatted,
        waDigits: phoneInfo.waDigits,
        valid: reasons.length === 0,
        reason: reasons.join(', '),
      })
    }

    return NextResponse.json({
      fileName: file.name,
      sheetName,
      rows: parsedRows,
      validCount: parsedRows.filter((r) => r.valid).length,
      invalidCount: parsedRows.filter((r) => !r.valid).length,
      truncated: nonEmptyRows.length - startIndex > MAX_BATCH_ROWS,
    }, { headers: { 'Cache-Control': 'no-store' } })
  }

  let body: Rec
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 })
  }

  const action = text(body.action, 40)
  if (action !== 'commit') {
    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 })
  }

  const classId = text(body.classId, 120)
  const rawRows = Array.isArray(body.rows) ? (body.rows as Rec[]) : []
  if (!classId || !rawRows.length || rawRows.length > MAX_BATCH_ROWS) {
    return NextResponse.json({ error: 'Select a valid class and upload at least 1 student row (max 300).' }, { status: 400 })
  }

  try {
    const result = await db.transaction(async (tx) => {
      await tx.insert(portalSchoolData).values({ schoolId, data: {} }).onConflictDoNothing()
      const [stored] = await tx
        .select()
        .from(portalSchoolData)
        .where(eq(portalSchoolData.schoolId, schoolId))
        .for('update')

      const data = (stored?.data && typeof stored.data === 'object' ? { ...stored.data } : {}) as Rec
      const classes = Array.isArray(data.classes) ? (data.classes as Rec[]) : []
      const cls = classes.find((c) => c.id === classId)
      if (!cls) throw new Error('Selected class was not found in this school.')

      const clsLabel = `${text(cls.name, 100)}${text(cls.section, 40) ? ` (${text(cls.section, 40)})` : ''}`
      const students = Array.isArray(data.students) ? [...(data.students as Rec[])] : []
      const teachers = Array.isArray(data.teachers) ? (data.teachers as Rec[]) : []
      const services = (data.services && typeof data.services === 'object' ? { ...(data.services as Rec) } : {}) as Rec
      const fees = Array.isArray(services.fees) ? [...(services.fees as Rec[])] : []
      const baseFees = (services.baseFees && typeof services.baseFees === 'object' ? services.baseFees : {}) as Record<string, Array<{ category: string; amount: number }>>
      const classBaseFees = Array.isArray(baseFees[classId]) ? baseFees[classId] : []
      const extras = (data.extras && typeof data.extras === 'object' ? { ...(data.extras as Rec) } : {}) as Rec
      let notifications = Array.isArray(extras.notifications) ? [...(extras.notifications as Rec[])] : []

      const existingRows = await tx
        .select({ loginId: portalAccounts.loginId })
        .from(portalAccounts)
        .where(eq(portalAccounts.schoolId, schoolId))
      const takenLogins = new Set(existingRows.map((r) => r.loginId.toLowerCase()))
      students.forEach((s) => {
        const key = text(s.adm ?? s.id, 40).toLowerCase()
        if (key) takenLogins.add(key)
      })

      const today = istDateString()
      const nowIso = new Date().toISOString()
      const classSubjects = Array.isArray(cls.subjects) ? (cls.subjects as Rec[]) : []
      const dailySeed: Record<string, string> = {}
      const classTeacher =
        teachers.find((t) => t.assignedClassId === classId) ||
        teachers.find((t) => text(t.name, 140).toLowerCase() === text(cls.classIncharge, 140).toLowerCase()) ||
        null

      const accountValues: Array<typeof portalAccounts.$inferInsert> = []
      const createdCredentials: Array<{
        adm: string
        name: string
        fatherName: string
        phone: string
        waDigits: string
        password: string
        message: string
        whatsappUrl: string
      }> = []
      const skipped: Array<{ adm: string; name: string; reason: string }> = []

      for (const row of rawRows) {
        const adm = text(row.adm, 40).replace(/\s+/g, '')
        const name = text(row.name, 140)
        const fatherName = text(row.fatherName, 140)
        const phoneInfo = normalizePhone(row.phone)

        if (!adm || !/^[a-zA-Z0-9._-]+$/.test(adm) || !name || !fatherName || !phoneInfo.valid) {
          skipped.push({ adm: adm || 'Row', name: name || 'Unknown', reason: 'Invalid admission no., name, father name, or mobile number.' })
          continue
        }
        if (takenLogins.has(adm.toLowerCase())) {
          skipped.push({ adm, name, reason: 'Admission number already exists.' })
          continue
        }
        takenLogins.add(adm.toLowerCase())

        const password = generateStudentPassword(8)
        const passwordHash = await hashPassword(password)
        const initials = name
          .split(/\s+/)
          .filter(Boolean)
          .map((p) => p[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || 'ST'

        accountValues.push({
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

        const subjectAttendance: Record<string, Record<string, string>> = { DAILY: { ...dailySeed } }
        classSubjects.forEach((sub) => {
          const code = text(sub.code, 40)
          if (code) subjectAttendance[code] = {}
        })

        const studentProfile: Rec = {
          adm,
          id: adm,
          schoolId,
          classId,
          name,
          fatherName,
          phone: phoneInfo.formatted,
          studentClass: text(cls.name, 100),
          doj: today,
          createdAt: nowIso,
          initials,
          photoUrl: '',
          email: `${adm}@student.edu.in`,
          averageAttendance: '',
          averageMarks: '',
          dueAmount: 'INR 0.00',
          lastFeeSync: 'Enrolled Today',
          subjectAttendance,
          exams: [],
          receipts: [],
        }

        if (classBaseFees.length) {
          feeScheduleMonths(today).forEach((month, monthIdx) => {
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

        students.push(studentProfile)

        const message = [
          `Welcome to ${school.schoolName}!`,
          `Admission confirmed for ${clsLabel}.`,
          `Student: ${name}`,
          `Father's Name: ${fatherName}`,
          `Admission No.: ${adm}`,
          `Password: ${password}`,
          `School ID: ${schoolId}`,
        ].join('\n')

        createdCredentials.push({
          adm,
          name,
          fatherName,
          phone: phoneInfo.formatted,
          waDigits: phoneInfo.waDigits,
          password,
          message,
          whatsappUrl: `https://wa.me/${phoneInfo.waDigits}?text=${encodeURIComponent(message)}`,
        })
      }

      if (!createdCredentials.length) {
        throw new Error(skipped[0]?.reason || 'No valid new students found to add.')
      }

      await tx.insert(portalAccounts).values(accountValues)

      // Notify Class Teacher in bell notifications ("<N> new added,") and deduplicate same-kind notifications
      const notifTitle = 'New Students Added'
      const teacherId = classTeacher ? text(classTeacher.id, 120) : ''
      notifications = notifications.filter(
        (n) =>
          !(
            n.title === notifTitle &&
            ((teacherId && n.teacherId === teacherId) || (n.targetRole === 'teacher' && n.classId === classId))
          )
      )
      notifications.unshift({
        id: randomUUID(),
        targetRole: 'teacher',
        teacherId,
        classId,
        title: notifTitle,
        body: `${createdCredentials.length} new added, (${clsLabel})`,
        date: today,
        read: false,
        createdAt: nowIso,
      })
      if (notifications.length > 3000) notifications.length = 3000

      const existingSf = extras.secureFolder && typeof extras.secureFolder === 'object' ? { ...(extras.secureFolder as Rec) } : {}
      const existingPasswords = existingSf.userPasswords && typeof existingSf.userPasswords === 'object' && !Array.isArray(existingSf.userPasswords)
        ? { ...(existingSf.userPasswords as Record<string, string>) }
        : {}
      for (const cred of createdCredentials) {
        existingPasswords[cred.adm.toLowerCase()] = cred.password
      }
      existingSf.userPasswords = existingPasswords

      await tx
        .update(portalSchoolData)
        .set({
          data: {
            ...data,
            students,
            services: { ...services, fees },
            extras: { ...extras, notifications, secureFolder: existingSf },
          },
          updatedAt: new Date(),
        })
        .where(and(eq(portalSchoolData.schoolId, schoolId), sql`${portalSchoolData.schoolId} = ${schoolId}`))

      return {
        addedCount: createdCredentials.length,
        skippedCount: skipped.length,
        skipped,
        classId,
        className: clsLabel,
        teacherId,
        teacherName: classTeacher ? text(classTeacher.name, 140) : text(cls.classIncharge, 140) || 'Class Teacher',
        students: createdCredentials,
      }
    })

    return NextResponse.json(result, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to mass add students.' }, { status: 400 })
  }
}

export const POST = guard(handlePOST)
