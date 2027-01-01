import { randomUUID } from 'node:crypto'

type Rec = Record<string, unknown>

const text = (v: unknown, max = 160) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function currentMonthKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function monthLabel(ym: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(ym)
  if (!m) return ym
  return new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })
}

export function normalizeSchoolPricing(raw: unknown) {
  const p = (raw && typeof raw === 'object' ? (raw as Rec) : {}) as Rec
  const mode: 'fixed' | 'per_student' = p.mode === 'per_student' ? 'per_student' : 'fixed'
  const offerPrice = Math.max(0, Math.round(Number(p.offerPrice) || 4999))
  const perStudentPrice = Math.max(0, Math.round(Number(p.perStudentPrice) || 50))
  const billingDay = Math.min(28, Math.max(1, Math.round(Number(p.billingDay) || 1)))
  return {
    mode,
    offerPrice,
    perStudentPrice,
    billingDay,
    updatedAt: text(p.updatedAt, 40),
    updatedBy: text(p.updatedBy, 120),
  }
}

export function computeMonthlySubscriptionAmount(
  pricing: ReturnType<typeof normalizeSchoolPricing>,
  studentCount: number,
) {
  if (pricing.mode === 'per_student') {
    const count = Math.max(0, Math.round(studentCount))
    const total = count * pricing.perStudentPrice
    return {
      amount: total,
      planLabel: `Per-Student Plan (${count} students × INR ${pricing.perStudentPrice}/student)`,
      items: [
        {
          name: `Monthly Platform Fee (${count} students × INR ${pricing.perStudentPrice.toLocaleString('en-IN')})`,
          amount: total,
        },
      ],
    }
  }
  return {
    amount: pricing.offerPrice,
    planLabel: 'Monthly Offer Plan',
    items: [{ name: 'Monthly School Platform Offer Price', amount: pricing.offerPrice }],
  }
}

export function ensureMonthlySubscriptionAndReminder(
  schoolData: Rec,
  companyName: string,
  forceReminder = false,
) {
  const students = Array.isArray(schoolData.students) ? (schoolData.students as Rec[]) : []
  const extras = (schoolData.extras && typeof schoolData.extras === 'object' ? { ...(schoolData.extras as Rec) } : {}) as Rec
  const pricing = normalizeSchoolPricing(extras.schoolPricing)
  const calc = computeMonthlySubscriptionAmount(pricing, students.length)
  const ym = currentMonthKey()
  const label = monthLabel(ym)
  const subId = `SUB-${ym}`
  const invoiceNo = `SUB-INV-${ym.replace('-', '').slice(2)}`

  let changed = false
  const subs = Array.isArray(extras.subscription) ? [...(extras.subscription as Rec[])] : []
  let curr = subs.find((item) => item.month === ym || item.id === subId)
  if (!curr) {
    curr = {
      id: subId,
      month: ym,
      label,
      plan: `${companyName} — ${calc.planLabel}`,
      amount: calc.amount,
      status: 'due',
      invoiceNo,
      items: calc.items,
      studentCount: students.length,
      pricingMode: pricing.mode,
    }
    subs.unshift(curr)
    changed = true
  } else if (curr.status !== 'paid') {
    const nextPlan = `${companyName} — ${calc.planLabel}`
    if (curr.amount !== calc.amount || curr.plan !== nextPlan || curr.studentCount !== students.length) {
      curr.label = label
      curr.plan = nextPlan
      curr.amount = calc.amount
      curr.items = calc.items
      curr.studentCount = students.length
      curr.pricingMode = pricing.mode
      changed = true
    }
  }
  extras.subscription = subs.slice(0, 36)

  const notifications = Array.isArray(extras.notifications) ? [...(extras.notifications as Rec[])] : []
  const isUnpaid = curr.status !== 'paid'
  const existingReminder = notifications.find(
    (n) => n.kind === 'subscription_reminder' && n.targetRole === 'principal' && n.month === ym,
  )
  const reminderTitle = `Monthly Subscription Due (${label})`
  const reminderBody =
    pricing.mode === 'per_student'
      ? `Your ${label} platform subscription is INR ${calc.amount.toLocaleString('en-IN')} (${students.length} students × INR ${pricing.perStudentPrice}/student). Tap View Subscription to review and pay.`
      : `Your ${label} platform subscription offer price is INR ${calc.amount.toLocaleString('en-IN')}. Tap View Subscription to review and pay.`

  if (isUnpaid && (!existingReminder || forceReminder)) {
    const filtered = notifications.filter(
      (n) => !(n.kind === 'subscription_reminder' && n.targetRole === 'principal' && n.month === ym),
    )
    filtered.unshift({
      id: randomUUID(),
      kind: 'subscription_reminder',
      targetRole: 'principal',
      actionView: 'principal-subscription',
      month: ym,
      title: reminderTitle,
      body: reminderBody,
      date: new Date().toISOString().slice(0, 10),
      read: false,
    })
    extras.notifications = filtered.slice(0, 3000)
    changed = true
  } else if (isUnpaid && existingReminder) {
    if (existingReminder.title !== reminderTitle || existingReminder.body !== reminderBody) {
      existingReminder.title = reminderTitle
      existingReminder.body = reminderBody
      changed = true
    }
    extras.notifications = notifications
  } else if (!isUnpaid && existingReminder) {
    extras.notifications = notifications.filter(
      (n) => !(n.kind === 'subscription_reminder' && n.targetRole === 'principal' && n.month === ym),
    )
    changed = true
  }

  return { extras, pricing, currentInvoice: curr, studentCount: students.length, changed }
}
