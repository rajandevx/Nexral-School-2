import { guard } from '@/lib/api-guard'
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalSchoolData } from '@/lib/db/schema'
import { getPortalSession } from '@/lib/portal-auth'
import { getCachedPlatformRawData, getCachedSchoolById, getCachedSchoolData } from '@/lib/cache/portal-cache'
import {
  callRazorpayApi,
  detectRazorpayMode,
  getAdminRazorpayCredentials,
  getSchoolRazorpayCredentials,
  maskRazorpayKeyId,
  verifyRazorpaySignature,
} from '@/lib/razorpay-server'
import { ensureMonthlySubscriptionAndReminder } from '@/lib/school-billing'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const PLATFORM_ID = '__platform__'

type Rec = Record<string, unknown>
type Fee = {
  id: string
  studentAdm: string
  month: string
  label: string
  amount: number
  paid: boolean
  issueId?: string
  category?: string
  paidAt?: string
  paidBy?: string
  receiptNo?: string
  paymentMethod?: string
  razorpayOrderId?: string
  razorpayPaymentId?: string
  baseFeeClassId?: string
  baseFeeKey?: string
}
type PendingOrder = {
  orderId: string
  studentAdm: string
  month: string
  amountInr: number
  amountPaise: number
  currency: 'INR'
  mode: string
  status: 'created' | 'verified' | 'failed'
  paymentId?: string
  failureReason?: string
  receiptNo?: string
  createdAt: string
  verifiedAt?: string
}
type PendingSubscriptionOrder = {
  orderId: string
  subscriptionId: string
  month: string
  label: string
  amountInr: number
  amountPaise: number
  currency: 'INR'
  mode: string
  status: 'created' | 'verified' | 'failed'
  paymentId?: string
  failureReason?: string
  receiptNo?: string
  createdAt: string
  verifiedAt?: string
}

const text = (value: unknown, max = 160) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const validMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value)

function syncStudentFeeSummary(students: Rec[], fees: Fee[], targetAdm: string) {
  const now = new Date()
  const currMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthName = (month: string) => {
    const match = /^(\d{4})-(\d{2})$/.exec(month)
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : month || 'Fee'
  }
  const formatInr = (value: number) => `INR ${value.toLocaleString('en-IN')}.00`

  for (const student of students) {
    const adm = String(student.adm ?? student.id ?? '')
    if (!adm || adm !== targetAdm) continue
    const ownFees = fees.filter((fee) => fee.studentAdm === adm)
    const unpaid = ownFees.filter((fee) => !fee.paid)
    const paid = ownFees.filter((fee) => fee.paid)
    const totalPending = unpaid.reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)
    const currPending = unpaid.filter((fee) => !fee.month || fee.month === currMonth).reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0)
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
      .map((item) => ({ id: item.id, title: item.title, date: item.date, amount: formatInr(item.amount) }))
  }
}

async function resolveSchoolSession() {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword || !current.account.schoolId) return null
  const school = await getCachedSchoolById(current.account.schoolId)
  if (!school || school.status !== 'approved') return null
  return { account: current.account, school }
}

async function loadPlatformData(): Promise<Rec> {
  return getCachedPlatformRawData()
}

function getPlatformCompanyNameFromData(platformData: Rec): string {
  const branding = platformData.branding && typeof platformData.branding === 'object' ? (platformData.branding as Rec) : {}
  return text(branding.companyName, 80) || 'EduSphere'
}

async function handleGET(request: Request) {
  const scope = new URL(request.url).searchParams.get('scope') || ''
  if (scope === 'admin' || scope === 'subscription') {
    const current = await getPortalSession()
    if (!current || current.account.mustChangePassword) {
      return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
    }
    const allowed = scope === 'admin'
      ? current.account.role === 'main_admin'
      : ['principal', 'main_admin'].includes(current.account.role)
    if (!allowed) return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
    const platformData = await loadPlatformData()
    const creds = getAdminRazorpayCredentials(platformData)
    return NextResponse.json({
      configured: Boolean(creds.keyId && creds.keySecret),
      mode: creds.mode,
      source: current.account.role === 'main_admin' ? creds.source : undefined,
      keyIdMask: maskRazorpayKeyId(creds.keyId),
      companyName: getPlatformCompanyNameFromData(platformData),
    }, { headers: { 'Cache-Control': 'no-store' } })
  }

  const ctx = await resolveSchoolSession()
  if (!ctx) return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  const stored = await getCachedSchoolData(ctx.school.schoolId)
  const storedData = (stored?.data ?? {}) as Rec
  const creds = getSchoolRazorpayCredentials(storedData)
  const storedExtras = (storedData.extras && typeof storedData.extras === 'object' ? (storedData.extras as Rec) : {}) as Rec
  const storedSf = (storedExtras.secureFolder && typeof storedExtras.secureFolder === 'object' ? (storedExtras.secureFolder as Rec) : {}) as Rec
  const onlinePaymentsEnabled = Boolean(storedSf.onlinePaymentsEnabled)
  const isAdmin = ['principal', 'accountant'].includes(ctx.account.role)
  return NextResponse.json({
    configured: Boolean(creds.keyId && creds.keySecret),
    onlinePaymentsEnabled,
    mode: creds.mode,
    source: isAdmin ? creds.source : undefined,
    keyIdMask: maskRazorpayKeyId(creds.keyId),
  }, { headers: { 'Cache-Control': 'no-store' } })
}

async function handlePOST(request: Request) {
  let body: Rec
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  const action = text(body.action, 40)

  if (action === 'test-admin-connection') {
    const current = await getPortalSession()
    if (!current || current.account.mustChangePassword || current.account.role !== 'main_admin') {
      return NextResponse.json({ error: 'Only Main Admin can test the Admin Razorpay gateway.' }, { status: 403 })
    }
    const platformData = await loadPlatformData()
    const creds = getAdminRazorpayCredentials(platformData)
    if (!creds.keyId || !creds.keySecret) {
      return NextResponse.json({ error: 'Save both Razorpay Key ID and Key Secret in Admin Secure Folder (or server env) first.' }, { status: 400 })
    }
    try {
      const check = await callRazorpayApi({
        path: '/v1/orders?count=1',
        method: 'GET',
        keyId: creds.keyId,
        keySecret: creds.keySecret,
      })
      if (!check.ok) {
        const rawDesc = check.data?.error?.description || `Razorpay rejected the keys (HTTP ${check.status}).`
        const hint = /access denied|authentication failed/i.test(rawDesc)
          ? `${rawDesc}. Check that the latest active Razorpay Key ID & Secret are saved in Admin Secure Folder and that IP restrictions are not blocking this server in Razorpay Dashboard.`
          : rawDesc
        return NextResponse.json({ error: hint }, { status: 400 })
      }
      return NextResponse.json({
        ok: true,
        mode: detectRazorpayMode(creds.keyId),
        source: creds.source,
        keyIdMask: maskRazorpayKeyId(creds.keyId),
        message: creds.mode === 'test'
          ? 'Connected to Admin Razorpay Test Mode successfully.'
          : 'Connected to Admin Razorpay Live Mode successfully.',
      })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to reach Razorpay.' }, { status: 502 })
    }
  }

  const ctx = await resolveSchoolSession()
  if (!ctx) return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  const { account, school } = ctx

  if (action === 'test-connection') {
    if (!['principal', 'accountant'].includes(account.role)) {
      return NextResponse.json({ error: 'Only Principal or Accountant can test payment gateway keys.' }, { status: 403 })
    }
    const [stored] = await db.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).limit(1)
    const savedCreds = getSchoolRazorpayCredentials(stored?.data as Rec | undefined)
    if (!savedCreds.keyId || !savedCreds.keySecret) {
      return NextResponse.json({ error: 'Save both Razorpay Key ID and Key Secret in Secure Folder first.' }, { status: 400 })
    }
    try {
      const check = await callRazorpayApi({
        path: '/v1/orders?count=1',
        method: 'GET',
        keyId: savedCreds.keyId,
        keySecret: savedCreds.keySecret,
      })
      if (!check.ok) {
        const desc = check.data?.error?.description || `Razorpay rejected the keys (HTTP ${check.status}).`
        return NextResponse.json({ error: desc }, { status: 400 })
      }
      return NextResponse.json({
        ok: true,
        mode: detectRazorpayMode(savedCreds.keyId),
        keyIdMask: maskRazorpayKeyId(savedCreds.keyId),
        message: savedCreds.mode === 'test'
          ? 'Connected to Razorpay Test Mode successfully.'
          : 'Connected to Razorpay Live Mode successfully.',
      })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to reach Razorpay.' }, { status: 502 })
    }
  }

  if (action === 'create-subscription-order') {
    if (account.role !== 'principal') {
      return NextResponse.json({ error: 'Only the school Principal can pay the platform subscription.' }, { status: 403 })
    }
    const platformData = await loadPlatformData()
    const creds = getAdminRazorpayCredentials(platformData)
    if (!creds.keyId || !creds.keySecret) {
      return NextResponse.json({
        error: 'Platform Razorpay gateway is not configured yet. Please contact the Main Admin.',
      }, { status: 400 })
    }
    const companyName = getPlatformCompanyNameFromData(platformData)
    const targetId = text(body.id, 60)
    const targetMonth = text(body.month, 20)

    const [stored] = await db.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).limit(1)
    const schoolData = (stored?.data ?? {}) as Rec
    const synced = ensureMonthlySubscriptionAndReminder(schoolData, companyName)
    const subs = Array.isArray(synced.extras.subscription) ? (synced.extras.subscription as Rec[]) : []
    const sub = subs.find((item) => (targetId && item.id === targetId) || (targetMonth && item.month === targetMonth))
      || synced.currentInvoice
    if (!sub) {
      return NextResponse.json({ error: 'Subscription invoice not found.' }, { status: 404 })
    }
    if (sub.status === 'paid') {
      return NextResponse.json({ error: 'This subscription month is already paid.' }, { status: 400 })
    }
    const amountInr = Math.round(Number(sub.amount))
    if (!Number.isSafeInteger(amountInr) || amountInr < 1 || amountInr > 10_000_000) {
      return NextResponse.json({ error: 'Subscription amount must be at least INR 1 for online payment.' }, { status: 400 })
    }
    const amountPaise = amountInr * 100
    const subId = text(sub.id, 60) || `SUB-${text(sub.month, 20)}`
    const subMonth = text(sub.month, 20)
    const subLabel = text(sub.label, 80) || subMonth || 'Monthly Subscription'
    const receiptTag = `SUB-${school.schoolId}-${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)

    let rzpOrder: { id?: string; amount?: number; currency?: string; status?: string }
    try {
      const created = await callRazorpayApi<{ id?: string; amount?: number; currency?: string; status?: string }>({
        path: '/v1/orders',
        method: 'POST',
        keyId: creds.keyId,
        keySecret: creds.keySecret,
        body: {
          amount: amountPaise,
          currency: 'INR',
          receipt: receiptTag,
          notes: {
            purpose: 'school_subscription',
            schoolId: school.schoolId,
            schoolName: school.schoolName.slice(0, 120),
            subscriptionId: subId,
            month: subMonth,
          },
        },
      })
      if (!created.ok || !created.data?.id) {
        const desc = created.data?.error?.description || 'Razorpay could not create the subscription order.'
        return NextResponse.json({ error: desc }, { status: 400 })
      }
      rzpOrder = created.data
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to reach Razorpay.' }, { status: 502 })
    }

    await db.transaction(async (tx) => {
      await tx.insert(portalSchoolData).values({ schoolId: school.schoolId, data: {} }).onConflictDoNothing()
      const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).for('update')
      const data = (row?.data ?? {}) as Rec
      const freshSynced = ensureMonthlySubscriptionAndReminder(data, companyName)
      const extras = { ...(freshSynced.extras as Rec) }
      const pendingSubOrders = Array.isArray(extras.pendingSubscriptionOrders)
        ? [...(extras.pendingSubscriptionOrders as PendingSubscriptionOrder[])]
        : []
      pendingSubOrders.unshift({
        orderId: String(rzpOrder.id),
        subscriptionId: subId,
        month: subMonth,
        label: subLabel,
        amountInr,
        amountPaise,
        currency: 'INR',
        mode: creds.mode,
        status: 'created',
        createdAt: new Date().toISOString(),
      })
      extras.pendingSubscriptionOrders = pendingSubOrders.slice(0, 500)
      await tx.update(portalSchoolData).set({ data: { ...data, extras }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, school.schoolId))
    })

    return NextResponse.json({
      orderId: rzpOrder.id,
      amountPaise,
      amountInr,
      currency: 'INR',
      keyId: creds.keyId,
      mode: creds.mode,
      subscriptionId: subId,
      month: subMonth,
      label: subLabel,
      companyName,
      schoolName: school.schoolName,
      principalName: school.principalName || account.displayName,
      schoolEmail: school.email || '',
      schoolPhone: school.phone || '',
    }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (action === 'verify-subscription-payment') {
    if (account.role !== 'principal') {
      return NextResponse.json({ error: 'Only the school Principal can verify subscription payments.' }, { status: 403 })
    }
    const orderId = text(body.razorpay_order_id, 120)
    const paymentId = text(body.razorpay_payment_id, 120)
    const signature = text(body.razorpay_signature, 256)
    if (!orderId || !paymentId || !signature) {
      return NextResponse.json({ error: 'Missing payment verification details. Subscription remains unpaid.' }, { status: 400 })
    }

    const platformData = await loadPlatformData()
    const creds = getAdminRazorpayCredentials(platformData)
    if (!creds.keyId || !creds.keySecret) {
      return NextResponse.json({ error: 'Admin Razorpay keys are not configured.' }, { status: 400 })
    }

    const sigValid = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature,
      keySecret: creds.keySecret,
    })
    if (!sigValid) {
      return NextResponse.json({ error: 'Payment signature verification failed. Subscription remains unpaid.' }, { status: 400 })
    }

    let livePayment: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string; method?: string }
    try {
      const check = await callRazorpayApi<{ id?: string; order_id?: string; amount?: number; currency?: string; status?: string; method?: string }>({
        path: `/v1/payments/${encodeURIComponent(paymentId)}`,
        method: 'GET',
        keyId: creds.keyId,
        keySecret: creds.keySecret,
      })
      if (!check.ok || !check.data?.id) {
        return NextResponse.json({ error: 'Could not confirm this payment with Razorpay. Subscription remains unpaid.' }, { status: 400 })
      }
      livePayment = check.data
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to verify payment with Razorpay.' }, { status: 502 })
    }

    if (livePayment.order_id !== orderId || String(livePayment.currency || '').toUpperCase() !== 'INR') {
      return NextResponse.json({ error: 'Payment does not match this subscription order. Subscription remains unpaid.' }, { status: 400 })
    }

    if (livePayment.status !== 'captured' && livePayment.status !== 'authorized') {
      return NextResponse.json({
        error: `Payment is not completed (status: ${livePayment.status || 'unknown'}). Subscription remains unpaid.`,
      }, { status: 400 })
    }

    let receiptNo = ''
    let creditedAmount = 0
    let paidMonth = ''
    try {
      await db.transaction(async (tx) => {
        const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).for('update')
        const data = (row?.data ?? {}) as Rec
        const extras = (data.extras && typeof data.extras === 'object' ? { ...(data.extras as Rec) } : {}) as Rec
        const pendingSubOrders = Array.isArray(extras.pendingSubscriptionOrders)
          ? [...(extras.pendingSubscriptionOrders as PendingSubscriptionOrder[])]
          : []
        const order = pendingSubOrders.find((o) => o.orderId === orderId)
        if (!order) throw new Error('Subscription order not found for this school.')
        if (order.status === 'verified') {
          receiptNo = order.receiptNo || ''
          creditedAmount = order.amountInr
          paidMonth = order.month
          return
        }
        if (Number(livePayment.amount) !== order.amountPaise) {
          order.status = 'failed'
          order.failureReason = 'Amount mismatch'
          extras.pendingSubscriptionOrders = pendingSubOrders
          await tx.update(portalSchoolData).set({ data: { ...data, extras }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, school.schoolId))
          throw new Error('Paid amount does not match the subscription order. Subscription remains unpaid.')
        }

        if (livePayment.status === 'authorized') {
          const cap = await callRazorpayApi<{ status?: string }>({
            path: `/v1/payments/${encodeURIComponent(paymentId)}/capture`,
            method: 'POST',
            keyId: creds.keyId,
            keySecret: creds.keySecret,
            body: { amount: order.amountPaise, currency: 'INR' },
          })
          if (!cap.ok || cap.data?.status !== 'captured') {
            throw new Error('Payment capture did not complete. Subscription remains unpaid.')
          }
        }

        const stamp = new Date().toISOString()
        receiptNo = `SUBRC-${stamp.slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 6).toUpperCase()}`
        const methodLabel = `${order.mode === 'test' ? 'Razorpay (Test)' : 'Razorpay'}${livePayment.method ? ` · ${String(livePayment.method).toUpperCase()}` : ''}`
        const subs = Array.isArray(extras.subscription) ? [...(extras.subscription as Rec[])] : []
        const sub = subs.find((item) => item.id === order.subscriptionId || (order.month && item.month === order.month))
        if (sub) {
          sub.status = 'paid'
          sub.paidAt = stamp
          sub.receiptNo = receiptNo
          sub.paymentMethod = methodLabel
          sub.razorpayOrderId = orderId
          sub.razorpayPaymentId = paymentId
        }
        extras.subscription = subs

        if (order.month && Array.isArray(extras.notifications)) {
          extras.notifications = (extras.notifications as Rec[]).filter(
            (n) => !(n.kind === 'subscription_reminder' && n.targetRole === 'principal' && n.month === order.month),
          )
        }

        order.status = 'verified'
        order.paymentId = paymentId
        order.receiptNo = receiptNo
        order.verifiedAt = stamp
        extras.pendingSubscriptionOrders = pendingSubOrders
        creditedAmount = order.amountInr
        paidMonth = order.month

        await tx.update(portalSchoolData).set({ data: { ...data, extras }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, school.schoolId))
      })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to verify subscription payment.' }, { status: 400 })
    }

    return NextResponse.json({
      verified: true,
      receiptNo,
      amountInr: creditedAmount,
      paymentId,
      orderId,
      month: paidMonth,
    }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (action === 'create-order') {
    if (account.role !== 'student') {
      return NextResponse.json({ error: 'Only students can start an online fee checkout.' }, { status: 403 })
    }
    const amountInr = Math.round(Number(body.amount))
    const monthFilter = text(body.month, 20)
    if ((monthFilter && !validMonth(monthFilter)) || !Number.isSafeInteger(amountInr) || amountInr < 1 || amountInr > 10_000_000) {
      return NextResponse.json({ error: 'Enter a valid payment amount in INR.' }, { status: 400 })
    }

    const [stored] = await db.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).limit(1)
    const schoolData = (stored?.data ?? {}) as Rec
    const schoolExtras = (schoolData.extras && typeof schoolData.extras === 'object' ? (schoolData.extras as Rec) : {}) as Rec
    const schoolSf = (schoolExtras.secureFolder && typeof schoolExtras.secureFolder === 'object' ? (schoolExtras.secureFolder as Rec) : {}) as Rec
    if (!schoolSf.onlinePaymentsEnabled) {
      return NextResponse.json({
        error: 'Online payments are currently turned off by the school. You can view your pending fees and download your fee slip.',
      }, { status: 403 })
    }
    const creds = getSchoolRazorpayCredentials(schoolData)
    if (!creds.keyId || !creds.keySecret) {
      return NextResponse.json({
        error: 'Online payments are not configured yet. Ask your school Principal or Accountant to add Razorpay keys inside the Secure Folder.',
      }, { status: 400 })
    }

    const services = (schoolData.services && typeof schoolData.services === 'object' ? schoolData.services : {}) as Rec
    const allFees = Array.isArray(services.fees) ? (services.fees as Fee[]) : []
    const unpaid = allFees.filter((f) => f.studentAdm === account.loginId && !f.paid && (!monthFilter || f.month === monthFilter))
    const totalDue = unpaid.reduce((sum, f) => sum + (Number(f.amount) || 0), 0)
    if (!unpaid.length || totalDue <= 0) {
      return NextResponse.json({ error: 'No pending fees found for this selection.' }, { status: 400 })
    }
    if (amountInr > totalDue) {
      return NextResponse.json({ error: `Amount exceeds pending due of INR ${totalDue.toLocaleString('en-IN')}.` }, { status: 400 })
    }

    const amountPaise = amountInr * 100
    const receiptTag = `ES-${account.loginId}-${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40)
    let rzpOrder: { id?: string; amount?: number; currency?: string; status?: string }
    try {
      const created = await callRazorpayApi<{ id?: string; amount?: number; currency?: string; status?: string }>({
        path: '/v1/orders',
        method: 'POST',
        keyId: creds.keyId,
        keySecret: creds.keySecret,
        body: {
          amount: amountPaise,
          currency: 'INR',
          receipt: receiptTag,
          notes: {
            schoolId: school.schoolId,
            studentAdm: account.loginId,
            month: monthFilter || 'all',
          },
        },
      })
      if (!created.ok || !created.data?.id) {
        const desc = created.data?.error?.description || 'Razorpay could not create the payment order.'
        return NextResponse.json({ error: desc }, { status: 400 })
      }
      rzpOrder = created.data
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to reach Razorpay.' }, { status: 502 })
    }

    const students = Array.isArray(schoolData.students) ? (schoolData.students as Rec[]) : []
    const stu = students.find((s) => s.adm === account.loginId || s.id === account.loginId) || {}

    await db.transaction(async (tx) => {
      const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).for('update')
      const data = (row?.data ?? {}) as Rec
      const extras = (data.extras && typeof data.extras === 'object' ? { ...(data.extras as Rec) } : {}) as Rec
      const pendingPayments = Array.isArray(extras.pendingPayments) ? [...(extras.pendingPayments as PendingOrder[])] : []
      pendingPayments.unshift({
        orderId: String(rzpOrder.id),
        studentAdm: account.loginId,
        month: monthFilter,
        amountInr,
        amountPaise,
        currency: 'INR',
        mode: creds.mode,
        status: 'created',
        createdAt: new Date().toISOString(),
      })
      extras.pendingPayments = pendingPayments.slice(0, 1000)
      await tx.update(portalSchoolData).set({ data: { ...data, extras }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, school.schoolId))
    })

    return NextResponse.json({
      orderId: rzpOrder.id,
      amountPaise,
      amountInr,
      currency: 'INR',
      keyId: creds.keyId,
      mode: creds.mode,
      schoolName: school.schoolName,
      studentName: text(stu.name, 140) || account.displayName,
      studentEmail: text(stu.email, 160),
      studentPhone: text(stu.phone, 30),
    }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (action === 'verify-payment') {
    if (account.role !== 'student') {
      return NextResponse.json({ error: 'Only students can verify their own online checkout.' }, { status: 403 })
    }
    const orderId = text(body.razorpay_order_id, 120)
    const paymentId = text(body.razorpay_payment_id, 120)
    const signature = text(body.razorpay_signature, 256)
    if (!orderId || !paymentId || !signature) {
      return NextResponse.json({ error: 'Missing payment verification details. Fee remains unpaid.' }, { status: 400 })
    }

    const [preRow] = await db.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).limit(1)
    const preData = (preRow?.data ?? {}) as Rec
    const creds = getSchoolRazorpayCredentials(preData)
    if (!creds.keyId || !creds.keySecret) {
      return NextResponse.json({ error: 'Razorpay keys are not configured.' }, { status: 400 })
    }

    // 1. Cryptographic signature check (HMAC-SHA256 with timingSafeEqual)
    const sigValid = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature,
      keySecret: creds.keySecret,
    })
    if (!sigValid) {
      return NextResponse.json({ error: 'Payment signature verification failed. Fee remains unpaid.' }, { status: 400 })
    }

    // 2. Server-to-server confirmation directly with Razorpay API before crediting any fee
    let livePayment: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string; method?: string }
    try {
      const check = await callRazorpayApi<{ id?: string; order_id?: string; amount?: number; currency?: string; status?: string; method?: string }>({
        path: `/v1/payments/${encodeURIComponent(paymentId)}`,
        method: 'GET',
        keyId: creds.keyId,
        keySecret: creds.keySecret,
      })
      if (!check.ok || !check.data?.id) {
        return NextResponse.json({ error: 'Could not confirm this payment with Razorpay. Fee remains unpaid.' }, { status: 400 })
      }
      livePayment = check.data
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to verify payment with Razorpay.' }, { status: 502 })
    }

    if (livePayment.order_id !== orderId || String(livePayment.currency || '').toUpperCase() !== 'INR') {
      return NextResponse.json({ error: 'Payment does not match this order. Fee remains unpaid.' }, { status: 400 })
    }

    if (livePayment.status !== 'captured' && livePayment.status !== 'authorized') {
      return NextResponse.json({
        error: `Payment is not completed (status: ${livePayment.status || 'unknown'}). Fee remains unpaid.`,
      }, { status: 400 })
    }

    // 3. Atomic credit inside DB transaction (prevents replay / double-payment)
    let receiptNo = ''
    let creditedAmount = 0
    try {
      await db.transaction(async (tx) => {
        const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, school.schoolId)).for('update')
        const data = (row?.data ?? {}) as Rec
        const extras = (data.extras && typeof data.extras === 'object' ? { ...(data.extras as Rec) } : {}) as Rec
        const pendingPayments = Array.isArray(extras.pendingPayments) ? [...(extras.pendingPayments as PendingOrder[])] : []
        const order = pendingPayments.find((o) => o.orderId === orderId && o.studentAdm === account.loginId)
        if (!order) throw new Error('Order not found for your account.')
        if (order.status === 'verified') {
          receiptNo = order.receiptNo || ''
          creditedAmount = order.amountInr
          return
        }
        if (Number(livePayment.amount) !== order.amountPaise) {
          order.status = 'failed'
          order.failureReason = 'Amount mismatch'
          extras.pendingPayments = pendingPayments
          await tx.update(portalSchoolData).set({ data: { ...data, extras }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, school.schoolId))
          throw new Error('Paid amount does not match the order amount. Fee remains unpaid.')
        }

        // If payment is authorized (manual capture mode), capture it first before marking paid
        if (livePayment.status === 'authorized') {
          const cap = await callRazorpayApi<{ status?: string }>({
            path: `/v1/payments/${encodeURIComponent(paymentId)}/capture`,
            method: 'POST',
            keyId: creds.keyId,
            keySecret: creds.keySecret,
            body: { amount: order.amountPaise, currency: 'INR' },
          })
          if (!cap.ok || cap.data?.status !== 'captured') {
            throw new Error('Payment capture did not complete. Fee remains unpaid.')
          }
        }

        const services = (data.services && typeof data.services === 'object' ? { ...(data.services as Rec) } : {}) as Rec
        const fees = Array.isArray(services.fees) ? [...(services.fees as Fee[])] : []
        const students = Array.isArray(data.students) ? [...(data.students as Rec[])] : []

        const unpaid = fees
          .filter((f) => f.studentAdm === account.loginId && !f.paid && (!order.month || f.month === order.month))
          .sort((a, b) => String(a.month || '').localeCompare(String(b.month || '')))
        const stamp = new Date().toISOString()
        receiptNo = `RC-${stamp.slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 6).toUpperCase()}`
        const methodLabel = `${order.mode === 'test' ? 'Razorpay (Test)' : 'Razorpay'}${livePayment.method ? ` · ${String(livePayment.method).toUpperCase()}` : ''}`
        const payerLabel = `${account.displayName} (${methodLabel})`

        let remaining = order.amountInr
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
            fee.paymentMethod = methodLabel
            fee.razorpayOrderId = orderId
            fee.razorpayPaymentId = paymentId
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
              paymentMethod: methodLabel,
              razorpayOrderId: orderId,
              razorpayPaymentId: paymentId,
              ...(fee.issueId ? { issueId: fee.issueId } : {}),
              ...(fee.baseFeeClassId ? { baseFeeClassId: fee.baseFeeClassId } : {}),
              ...(fee.baseFeeKey ? { baseFeeKey: fee.baseFeeKey } : {}),
            })
            remaining = 0
          }
        }
        if (addedSplits.length) fees.push(...addedSplits)
        services.fees = fees

        order.status = 'verified'
        order.paymentId = paymentId
        order.receiptNo = receiptNo
        order.verifiedAt = stamp
        extras.pendingPayments = pendingPayments
        creditedAmount = order.amountInr

        syncStudentFeeSummary(students, fees, account.loginId)
        await tx.update(portalSchoolData).set({ data: { ...data, students, services, extras }, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, school.schoolId))
      })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to verify payment.' }, { status: 400 })
    }

    return NextResponse.json({
      verified: true,
      receiptNo,
      amountInr: creditedAmount,
      paymentId,
      orderId,
    }, { headers: { 'Cache-Control': 'no-store' } })
  }

  return NextResponse.json({ error: 'Unsupported payment action.' }, { status: 400 })
}

export const GET = guard(handleGET)
export const POST = guard(handlePOST)
