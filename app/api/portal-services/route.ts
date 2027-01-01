import { guard } from '@/lib/api-guard'
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalSchoolData } from '@/lib/db/schema'
import { getPortalSession } from '@/lib/portal-auth'
import {
  getCachedSchoolActiveAccounts,
  getCachedSchoolById,
  getCachedSchoolData,
} from '@/lib/cache/portal-cache'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

type Issue = { id: string; studentAdm: string; title: string; issueDate: string; renewalDate: string; returned: boolean }
type Fee = { id: string; studentAdm: string; month: string; label: string; amount: number; paid: boolean; issueId?: string; category?: string; paidAt?: string; paidBy?: string; receiptNo?: string; paymentMethod?: string; baseFeeClassId?: string; baseFeeKey?: string }
type FeeItem = { category: string; amount: number }
type Services = { issues: Issue[]; fees: Fee[]; baseFees: Record<string, FeeItem[]>; receiptAssets?: { letterheadUrl?: string; principalSignatureUrl?: string; accountantSignatureUrl?: string; headOfSchoolSignatureUrl?: string } }
const empty = (): Services => ({ issues: [], fees: [], baseFees: {} })
function servicesFrom(value: unknown): Services {
  if (!value || typeof value !== 'object') return empty()
  const data = value as Partial<Services>
  return {
    issues: Array.isArray(data.issues) ? data.issues : [],
    fees: Array.isArray(data.fees) ? data.fees : [],
    baseFees: data.baseFees && typeof data.baseFees === 'object' ? data.baseFees : {},
    receiptAssets: data.receiptAssets && typeof data.receiptAssets === 'object' ? data.receiptAssets : {},
  }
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
const text = (value: unknown, max = 150) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
const validMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value)

async function handleGET() {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword || !current.account.schoolId || !['principal', 'librarian', 'accountant', 'student', 'teacher'].includes(current.account.role)) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  }
  const { account } = current
  const schoolId = account.schoolId!
  const [school, stored, staffAccounts] = await Promise.all([
    getCachedSchoolById(schoolId),
    getCachedSchoolData(schoolId),
    account.role === 'principal' ? getCachedSchoolActiveAccounts(schoolId) : Promise.resolve([]),
  ])
  if (school?.status !== 'approved') return NextResponse.json({ error: 'School access is unavailable.' }, { status: 403 })
  const data = stored?.data ?? {}
  const services = servicesFrom(data.services)
  const profiles = Array.isArray(data.students) ? data.students as Record<string, unknown>[] : []
  const savedClasses = Array.isArray(data.classes) ? data.classes as Record<string, unknown>[] : []
  const savedTeachers = Array.isArray(data.teachers) ? data.teachers as Record<string, unknown>[] : []
  const extrasObj = data.extras && typeof data.extras === 'object' ? (data.extras as Record<string, unknown>) : {}
  const staffProfilesMap = extrasObj.staffProfiles && typeof extrasObj.staffProfiles === 'object' && !Array.isArray(extrasObj.staffProfiles)
    ? (extrasObj.staffProfiles as Record<string, Record<string, unknown>>)
    : {}
  const teacherRecord = account.role === 'teacher' ? savedTeachers.find(t => t.id === account.loginId) : null
  if (account.role === 'teacher' && teacherRecord?.locked) {
    return NextResponse.json({ error: 'Your profile is locked by the Principal. Only Console chat with the Principal works.' }, { status: 403 })
  }
  if (account.role === 'student') {
    const stuRecord = profiles.find(p => p.adm === account.loginId || p.id === account.loginId)
    if (stuRecord?.locked) {
      return NextResponse.json({ error: 'Your profile is locked by the Principal. Only Console chat with the Principal works.' }, { status: 403 })
    }
  }
  if ((account.role === 'accountant' || account.role === 'librarian') && staffProfilesMap[account.loginId]?.locked) {
    return NextResponse.json({ error: 'Your profile is locked by the Principal. Only Console chat with the Principal works.' }, { status: 403 })
  }
  const teacherClassId = account.role === 'teacher'
    ? (typeof teacherRecord?.assignedClassId === 'string'
        ? String(teacherRecord.assignedClassId)
        : null)
    : null
  const classStudentAdms = new Set(
    teacherClassId
      ? profiles.filter(p => p.classId === teacherClassId).map(p => String(p.adm ?? p.id))
      : [],
  )
  const visibleProfiles = account.role === 'student'
    ? []
    : account.role === 'teacher'
      ? (teacherClassId ? profiles.filter(p => p.classId === teacherClassId) : [])
      : profiles
  const students = visibleProfiles.map(p => ({ adm: p.adm, name: p.name, classId: p.classId, studentClass: p.studentClass, doj: p.doj, phone: p.phone }))
  const visibleClasses = account.role === 'student'
    ? []
    : account.role === 'teacher'
      ? (teacherClassId ? savedClasses.filter(c => c.id === teacherClassId) : [])
      : savedClasses
  const classes = visibleClasses.map(c => ({ id: c.id, name: c.name, section: c.section, classIncharge: c.classIncharge, room: c.room }))
  const visibleFees = account.role === 'student'
    ? services.fees.filter(f => f.studentAdm === account.loginId)
    : account.role === 'librarian'
      ? services.fees.filter(f => f.issueId)
      : account.role === 'teacher'
        ? services.fees.filter(f => classStudentAdms.has(f.studentAdm))
        : services.fees
  const visibleBaseFees = account.role === 'teacher'
    ? (teacherClassId && services.baseFees[teacherClassId] ? { [teacherClassId]: services.baseFees[teacherClassId] } : {})
    : ['accountant', 'principal'].includes(account.role)
      ? services.baseFees
      : {}
  const staff = account.role === 'principal'
    ? staffAccounts.map((a) => ({ id: a.loginId, name: a.displayName, role: a.role }))
    : []
  const enrichedStaff = staff
    .filter(a => ['librarian', 'accountant'].includes(a.role))
    .map(a => {
      const sp = staffProfilesMap[a.id] || {}
      return {
        ...a,
        phone: typeof sp.phone === 'string' ? sp.phone : '',
        email: typeof sp.email === 'string' ? sp.email : '',
        address: typeof sp.address === 'string' ? sp.address : '',
        assignedClassId: typeof sp.assignedClassId === 'string' ? sp.assignedClassId : '',
        qualification: typeof sp.qualification === 'string' ? sp.qualification : '',
        designation: typeof sp.designation === 'string' ? sp.designation : '',
        joinedAt: typeof sp.joinedAt === 'string' ? sp.joinedAt : '',
        locked: Boolean(sp.locked),
      }
    })
  return NextResponse.json({
    issues: account.role === 'student' ? services.issues.filter(i => i.studentAdm === account.loginId) : account.role === 'accountant' || account.role === 'teacher' ? [] : services.issues,
    fees: visibleFees,
    baseFees: visibleBaseFees,
    receiptAssets: ['student', 'accountant', 'principal', 'teacher'].includes(account.role) ? services.receiptAssets ?? {} : {},
    students,
    classes,
    staff: enrichedStaff,
  }, { headers: { 'Cache-Control': 'no-store' } })
}

type FeeSummaryTarget = Record<string, unknown>
function syncStudentsWithFees(students: FeeSummaryTarget[], fees: Fee[], targetAdm?: string) {
  const now = new Date()
  const currMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthName = (month: string) => {
    const match = /^(\d{4})-(\d{2})$/.exec(month)
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : month || 'Fee'
  }
  const formatInr = (value: number) => `INR ${value.toLocaleString('en-IN')}.00`

  for (const student of students) {
    const adm = String(student.adm ?? student.id ?? '')
    if (!adm || (targetAdm && adm !== targetAdm)) continue
    const ownFees = fees.filter(fee => fee.studentAdm === adm)
    const unpaid = ownFees.filter(fee => !fee.paid)
    const paid = ownFees.filter(fee => fee.paid)
    const totalPending = unpaid.reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)
    const currPending = unpaid.filter(fee => !fee.month || fee.month === currMonth).reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)
    const paidTotal = paid.reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)

    const receiptGroups = new Map<string, { id: string; title: string; date: string; amount: number }>()
    for (const fee of paid) {
      const key = fee.receiptNo || `${fee.month || 'undated'}:${fee.paidAt || fee.id}`
      const existing = receiptGroups.get(key) || {
        id: fee.receiptNo || key,
        title: `${monthName(String(fee.month || ''))} Fee`,
        date: typeof fee.paidAt === 'string' && fee.paidAt ? fee.paidAt.slice(0, 10) : now.toISOString().slice(0, 10),
        amount: 0,
      }
      existing.amount += Number(fee.amount) || 0
      receiptGroups.set(key, existing)
    }

    student.dueAmount = formatInr(totalPending)
    student.currentMonthDue = formatInr(currPending)
    student.paidAmount = paidTotal
    student.lastFeeSync = totalPending === 0 && paidTotal > 0
      ? 'All fees paid'
      : currPending === 0 && totalPending > 0
        ? 'Current month paid'
        : totalPending > 0
          ? `INR ${totalPending.toLocaleString('en-IN')} pending`
          : 'Synced'
    student.receipts = [...receiptGroups.values()]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(item => ({ id: item.id, title: item.title, date: item.date, amount: formatInr(item.amount) }))
  }
}

async function handlePOST(request: Request) {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword || !current.account.schoolId || !['librarian', 'accountant', 'principal', 'student'].includes(current.account.role)) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  }
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  const schoolId = current.account.schoolId
  const school = await getCachedSchoolById(schoolId)
  if (school?.status !== 'approved') return NextResponse.json({ error: 'School access is unavailable.' }, { status: 403 })
  const role = current.account.role
  const action = text(body.action)
  if (role === 'student' && ['pay-month', 'pay-amount'].includes(action)) {
    return NextResponse.json({ error: 'Student payments must be completed and verified through the school’s active online payment gateway.' }, { status: 403 })
  }
  if (role === 'student') {
    return NextResponse.json({ error: 'Students cannot modify fee records directly.' }, { status: 403 })
  }
  try {
    await db.transaction(async tx => {
      const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, schoolId)).for('update')
      let data: Record<string, unknown>
      if (row?.data) {
        data = row.data
      } else {
        await tx.insert(portalSchoolData).values({ schoolId, data: {} }).onConflictDoNothing()
        data = {}
      }
      const extrasObj = data.extras && typeof data.extras === 'object' ? (data.extras as Record<string, unknown>) : {}
      const staffProfilesMap = extrasObj.staffProfiles && typeof extrasObj.staffProfiles === 'object' && !Array.isArray(extrasObj.staffProfiles)
        ? (extrasObj.staffProfiles as Record<string, Record<string, unknown>>)
        : {}
      if ((role === 'accountant' || role === 'librarian') && staffProfilesMap[current.account.loginId]?.locked) {
        throw new Error('Your profile is locked by the Principal. Only Console chat with the Principal works.')
      }
      const services = servicesFrom(data.services)
      const students = Array.isArray(data.students) ? data.students as Record<string, unknown>[] : []
      const adm = text(body.studentAdm, 120)
      const studentExists = students.some(s => s.adm === adm || s.id === adm)
      let syncAdm: string | undefined = adm || undefined
      if (action === 'apply-base-fees' && (role === 'accountant' || role === 'principal')) {
        const classId = text(body.classId, 120)
        const defaults = services.baseFees[classId] || []
        if (!defaults.length) throw new Error('Set the class base fees first.')
        for (const student of students.filter(item => item.classId === classId)) {
          if (!student.doj) throw new Error('Set each student’s date of joining before applying base fees.')
          feeScheduleMonths(student.doj).forEach((month, index) => defaults.forEach(item => {
            if (index > 0 && /admission/i.test(item.category)) return
            const key = item.category.toLowerCase()
            if (services.fees.some(fee => fee.studentAdm === student.adm && fee.baseFeeClassId === classId && fee.month === month && fee.baseFeeKey === key)) return
            services.fees.push({ id: randomUUID(), studentAdm: String(student.adm), month, label: item.category, category: item.category, amount: item.amount, paid: false, baseFeeClassId: classId, baseFeeKey: key })
          }))
        }
        syncAdm = undefined
      } else if (action === 'set-base-fees' && (role === 'accountant' || role === 'principal')) {
        const classId = text(body.classId, 120)
        const items = Array.isArray(body.items) ? body.items as Record<string, unknown>[] : []
        const classes = Array.isArray(data.classes) ? data.classes as Record<string, unknown>[] : []
        if (!classes.some(item => item.id === classId) || items.length > 20) throw new Error('Choose a valid class and fee items.')
        const validated = items.map(item => ({ category: text(item.category, 40), amount: Number(item.amount) }))
          .filter(item => item.category && Number.isSafeInteger(item.amount) && item.amount > 0 && item.amount <= 10000000)
        if (!validated.length || validated.length !== items.filter(item => text(item.category, 40)).length) throw new Error('Enter valid fee item names and whole-number amounts.')
        services.baseFees[classId] = validated
        const classStudents = students.filter(student => student.classId === classId)
        for (const student of classStudents) {
          const months = feeScheduleMonths(student.doj)
          services.fees = services.fees.filter(fee => !(fee.studentAdm === student.adm && fee.baseFeeClassId === classId && !fee.paid))
          if (!student.doj) throw new Error('Set each student’s date of joining before applying base fees.')
          months.forEach((month, index) => validated.forEach(item => {
            if (index > 0 && /admission/i.test(item.category)) return
            const key = item.category.toLowerCase()
            const alreadyPaid = services.fees.some(fee => fee.studentAdm === student.adm && fee.baseFeeClassId === classId && fee.month === month && fee.baseFeeKey === key && fee.paid)
            if (alreadyPaid) return
            services.fees.push({ id: randomUUID(), studentAdm: String(student.adm), month, label: item.category, category: item.category, amount: item.amount, paid: false, baseFeeClassId: classId, baseFeeKey: key })
          }))
        }
        syncAdm = undefined
      } else if (action === 'issue' && role === 'librarian') {
        const title = text(body.title), issueDate = text(body.issueDate), renewalDate = text(body.renewalDate)
        if (!studentExists || !title || !validDate(issueDate) || !validDate(renewalDate) || renewalDate < issueDate) throw new Error('Choose a student, book title and valid dates.')
        if (services.issues.filter(issue => issue.studentAdm === adm && issue.issueDate === issueDate).length >= 2) throw new Error('A student may issue at most two books per day.')
        if (services.issues.some(issue => issue.studentAdm === adm && issue.title.trim().toLowerCase() === title.toLowerCase() && !issue.returned)) throw new Error('This student already has this book checked out.')
        services.issues.unshift({ id: randomUUID(), studentAdm: adm, title, issueDate, renewalDate, returned: false })
        const extras = (data.extras && typeof data.extras === 'object' ? data.extras : {}) as Record<string, unknown>
        const notifications = (Array.isArray(extras.notifications) ? extras.notifications as Record<string, unknown>[] : []).filter((n) => !(n.studentAdm === adm && n.title === 'Library book issued'))
        notifications.unshift({ id: randomUUID(), studentAdm: adm, title: 'Library book issued', body: `"${title}" was issued to you. Please return it by ${renewalDate}.`, date: issueDate, read: false })
        data.extras = { ...extras, notifications: notifications.slice(0, 3000) }
      } else if (action === 'return' && role === 'librarian') {
        const issue = services.issues.find(i => i.id === body.id)
        if (!issue || issue.returned) throw new Error('Book issue not found.')
        issue.returned = true
      } else if (action === 'fine' && role === 'librarian') {
        const issue = services.issues.find(i => i.id === body.id)
        const amount = Number(body.amount), month = text(body.month), reason = text(body.reason)
        if (!issue || issue.returned || !validMonth(month) || !reason || !Number.isSafeInteger(amount) || amount < 1 || amount > 10000000) throw new Error('Enter a valid fine, month and reason. Returned books cannot be fined.')
        services.fees.unshift({ id: randomUUID(), studentAdm: issue.studentAdm, month, label: `Library fine: ${issue.title} — ${reason}`, amount, paid: false, issueId: issue.id })
        const extras = (data.extras && typeof data.extras === 'object' ? data.extras : {}) as Record<string, unknown>
        const notifications = (Array.isArray(extras.notifications) ? extras.notifications as Record<string, unknown>[] : []).filter((n) => !(n.studentAdm === issue.studentAdm && n.title === 'Library fine added'))
        notifications.unshift({ id: randomUUID(), studentAdm: issue.studentAdm, title: 'Library fine added', body: `A fine of INR ${amount.toLocaleString('en-IN')} was added for "${issue.title}": ${reason}.`, date: new Date().toISOString().slice(0, 10), read: false })
        data.extras = { ...extras, notifications: notifications.slice(0, 3000) }
        syncAdm = issue.studentAdm
      } else if (action === 'add-fee' && role === 'accountant') {
        const amount = Number(body.amount), month = text(body.month), label = text(body.label)
        const category = text(body.category, 40) || 'Other'
        const student = students.find(item => item.adm === adm || item.id === adm)
        if (!studentExists || !validMonth(month) || !label || !Number.isSafeInteger(amount) || amount < 1 || amount > 10000000) throw new Error('Choose a student and enter a valid fee, month and amount.')
        if (/admission/i.test(category) && (!student?.doj || month !== String(student.doj).slice(0, 7) || services.fees.some(fee => fee.studentAdm === adm && /admission/i.test(fee.category || fee.label)))) throw new Error('Admission fees can only be charged once, in the student’s joining month.')
        services.fees.unshift({ id: randomUUID(), studentAdm: adm, month, label, amount, paid: false, category })
      } else if (action === 'set-receipt-assets' && (role === 'accountant' || role === 'principal')) {
        const assets = body.assets && typeof body.assets === 'object' ? body.assets as Record<string, unknown> : {}
        const safeUrl = (value: unknown) => {
          if (typeof value !== 'string' || value.length > 2048) return ''
          if (/^\/api\/portal-files\?id=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) return value
          try { return new URL(value).protocol === 'https:' ? value : '' } catch { return '' }
        }
        services.receiptAssets = {
          letterheadUrl: safeUrl(assets.letterheadUrl),
          principalSignatureUrl: safeUrl(assets.principalSignatureUrl),
          accountantSignatureUrl: safeUrl(assets.accountantSignatureUrl),
          headOfSchoolSignatureUrl: safeUrl(assets.headOfSchoolSignatureUrl),
        }
      } else if (action === 'set-paid' && role === 'accountant') {
        const fee = services.fees.find(f => f.id === body.id)
        if (!fee || typeof body.paid !== 'boolean') throw new Error('Fee item not found.')
        fee.paid = body.paid
        fee.paidAt = body.paid ? new Date().toISOString() : undefined
        fee.paidBy = body.paid ? current.account.displayName : undefined
        fee.receiptNo = body.paid ? `RC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 6).toUpperCase()}` : undefined
        syncAdm = fee.studentAdm
      } else if (action === 'pay-month' && role === 'accountant') {
        const month = text(body.month)
        if (!validMonth(month) || !studentExists) throw new Error('Choose a student and month.')
        const stamp = new Date().toISOString()
        const due = services.fees.filter(f => f.studentAdm === adm && f.month === month && !f.paid)
        if (!due.length) throw new Error('Nothing is due for this month.')
        const method = text(body.paymentMethod, 40)
        const allowedMethod = ['UPI', 'Card', 'Net Banking', 'Cash', 'Accountant'].includes(method) ? method : 'Accountant'
        const payerLabel = current.account.displayName
        const receiptNo = `RC-${stamp.slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 6).toUpperCase()}`
        due.forEach(f => { f.paid = true; f.paidAt = stamp; f.paidBy = payerLabel; f.receiptNo = receiptNo; f.paymentMethod = allowedMethod })
      } else if (action === 'pay-amount' && role === 'accountant') {
        const amount = Number(body.amount)
        const monthFilter = text(body.month, 20)
        if (!studentExists || (monthFilter && !validMonth(monthFilter)) || !Number.isSafeInteger(amount) || amount < 1 || amount > 10000000) {
          throw new Error('Choose a student and enter a valid whole-number payment amount.')
        }
        const unpaid = services.fees
          .filter(f => f.studentAdm === adm && !f.paid && (!monthFilter || f.month === monthFilter))
          .sort((a, b) => String(a.month || '').localeCompare(String(b.month || '')))
        const totalDue = unpaid.reduce((sum, f) => sum + (Number(f.amount) || 0), 0)
        if (!unpaid.length || totalDue <= 0) throw new Error('No pending fees found for this selection.')
        if (amount > totalDue) throw new Error(`Amount exceeds pending due of INR ${totalDue.toLocaleString('en-IN')}.`)
        const stamp = new Date().toISOString()
        const method = text(body.paymentMethod, 40)
        const allowedMethod = ['UPI', 'Card', 'Net Banking', 'Cash', 'Accountant'].includes(method) ? method : 'Accountant'
        const payerLabel = current.account.displayName
        const receiptNo = `RC-${stamp.slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 6).toUpperCase()}`
        let remaining = amount
        const addedSplits: Fee[] = []
        for (const fee of unpaid) {
          if (remaining <= 0) break
          const feeAmt = Number(fee.amount) || 0
          if (feeAmt <= 0) continue
          if (feeAmt <= remaining) {
            fee.paid = true
            fee.paidAt = stamp
            fee.paidBy = payerLabel
            fee.receiptNo = receiptNo
            fee.paymentMethod = allowedMethod
            remaining -= feeAmt
          } else {
            fee.amount = feeAmt - remaining
            addedSplits.push({
              id: randomUUID(),
              studentAdm: fee.studentAdm,
              month: fee.month,
              category: fee.category,
              label: `${fee.label} (Paid INR ${remaining.toLocaleString('en-IN')})`,
              amount: remaining,
              paid: true,
              paidAt: stamp,
              paidBy: payerLabel,
              receiptNo,
              paymentMethod: allowedMethod,
              ...(fee.issueId ? { issueId: fee.issueId } : {}),
              ...(fee.baseFeeClassId ? { baseFeeClassId: fee.baseFeeClassId } : {}),
              ...(fee.baseFeeKey ? { baseFeeKey: fee.baseFeeKey } : {}),
            })
            remaining = 0
          }
        }
        if (addedSplits.length) services.fees.push(...addedSplits)
      } else if (action === 'delete-fee' && role === 'accountant') {
        const fee = services.fees.find(f => f.id === body.id)
        if (!fee || fee.issueId) throw new Error('Library fines cannot be deleted here.')
        services.fees = services.fees.filter(f => f.id !== fee.id)
        syncAdm = fee.studentAdm
      } else {
        throw new Error('Action is not permitted.')
      }
      if (services.issues.length > 5000 || services.fees.length > 10000) throw new Error('Record limit reached.')
      syncStudentsWithFees(students, services.fees, syncAdm)
      await tx.update(portalSchoolData).set({ data: { ...data, students, services }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, schoolId))
    })
    return NextResponse.json({ saved: true })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to save.' }, { status: 400 })
  }
}
export const GET = guard(handleGET)
export const POST = guard(handlePOST)
