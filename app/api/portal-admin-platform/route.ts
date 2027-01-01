import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { and, eq, inArray } from 'drizzle-orm'
import { guard } from '@/lib/api-guard'
import { db } from '@/lib/db'
import { portalAccounts, portalSchoolData, portalSchools } from '@/lib/db/schema'
import { getPortalSession, hashPassword, verifyPassword } from '@/lib/portal-auth'
import {
  computeMonthlySubscriptionAmount,
  currentMonthKey,
  ensureMonthlySubscriptionAndReminder,
  monthLabel,
  normalizeSchoolPricing,
} from '@/lib/school-billing'

import { getAdminRazorpayCredentials, maskRazorpayKeyId } from '@/lib/razorpay-server'
import { initializeMongoDatabase } from '@/lib/db/mongodb'
import {
  DATABASE_NAME_RE,
  DEFAULT_DATABASE_ID,
  getDefaultDatabase,
  getDefaultMongoDbName,
  normalizePlatformDatabases,
  slugifyDatabaseId,
  type PlatformDatabase,
} from '@/lib/platform-databases'
import {
  getCachedAdminAccounts,
  getCachedAllSchools,
  getCachedPlatformBranding,
  getCachedPlatformRawData,
  getCachedSchoolDataRows,
  getCachedSchoolsRequestedBy,
} from '@/lib/cache/portal-cache'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const PLATFORM_ID = '__platform__'
const ADMIN_ROLES = ['main_admin', 'sub_admin'] as const
const DEFAULT_SECURE_PASS = '9900'

type Rec = Record<string, unknown>

const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const safeLogoUrl = (v: unknown) => {
  const s = text(v, 300)
  if (!s) return ''
  return /^\/api\/portal-files\?id=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s) ? s : ''
}
const maskSecret = (raw: string) => {
  const s = raw.trim()
  if (!s) return ''
  if (s.length <= 4) return '••••'
  return `••••${s.slice(-4)}`
}
const roleShort = (role: string) =>
  role === 'main_admin' ? 'main' : role === 'sub_admin' ? 'sub' : role

type PlatformStore = {
  branding: {
    companyName: string
    logoUrl: string
  }
  secureFolder: {
    passwordHash?: string
    mobile: string
    upiId: string
    paymentQrUrl: string
    paymentGatewayId: string
    paymentGatewaySecret?: string
    updatedAt?: string
    updatedBy?: string
  }
  adminMessages: Rec[]
  adminNotifications: Rec[]
  databases: PlatformDatabase[]
}

function normalizePlatform(raw: Rec | undefined): PlatformStore {
  const b = (raw?.branding && typeof raw.branding === 'object' ? (raw.branding as Rec) : {}) as Rec
  const sf = (raw?.secureFolder && typeof raw.secureFolder === 'object' ? (raw.secureFolder as Rec) : {}) as Rec
  return {
    branding: {
      companyName: text(b.companyName, 80) || 'EduSphere',
      logoUrl: safeLogoUrl(b.logoUrl),
    },
    secureFolder: {
      ...(typeof sf.passwordHash === 'string' && sf.passwordHash ? { passwordHash: sf.passwordHash } : {}),
      mobile: text(sf.mobile, 30),
      upiId: text(sf.upiId, 120),
      paymentQrUrl: safeLogoUrl(sf.paymentQrUrl),
      paymentGatewayId: text(sf.paymentGatewayId, 160),
      ...(typeof sf.paymentGatewaySecret === 'string' && sf.paymentGatewaySecret ? { paymentGatewaySecret: sf.paymentGatewaySecret } : {}),
      updatedAt: text(sf.updatedAt, 40) || undefined,
      updatedBy: text(sf.updatedBy, 120) || undefined,
    },
    adminMessages: Array.isArray(raw?.adminMessages) ? (raw!.adminMessages as Rec[]) : [],
    adminNotifications: Array.isArray(raw?.adminNotifications) ? (raw!.adminNotifications as Rec[]) : [],
    databases: normalizePlatformDatabases(raw?.databases),
  }
}

function sanitizeSecureSummary(store: PlatformStore) {
  const secret = store.secureFolder.paymentGatewaySecret || ''
  return {
    companyName: store.branding.companyName,
    logoUrl: store.branding.logoUrl,
    mobile: store.secureFolder.mobile,
    upiId: store.secureFolder.upiId,
    paymentQrUrl: store.secureFolder.paymentQrUrl,
    paymentGatewayId: store.secureFolder.paymentGatewayId,
    hasPaymentSecret: Boolean(secret),
    paymentSecretMask: maskSecret(secret),
    hasCustomPassword: Boolean(store.secureFolder.passwordHash),
    updatedAt: store.secureFolder.updatedAt || '',
    updatedBy: store.secureFolder.updatedBy || '',
  }
}

async function verifyAdminSecurePassword(store: PlatformStore, supplied: string): Promise<boolean> {
  if (!supplied) return false
  if (store.secureFolder.passwordHash) {
    return verifyPassword(supplied, store.secureFolder.passwordHash)
  }
  return supplied === DEFAULT_SECURE_PASS
}

async function getPlatformStore(): Promise<PlatformStore> {
  const data = await getCachedPlatformRawData()
  return normalizePlatform(data as Rec)
}

async function handleGET(request: Request) {
  const url = new URL(request.url)

  if (url.searchParams.get('public') === '1') {
    const branding = await getCachedPlatformBranding()
    return NextResponse.json(
      { branding },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const store = await getPlatformStore()

  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
  }

  if (!ADMIN_ROLES.includes(current.account.role as (typeof ADMIN_ROLES)[number])) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
  }

  const me = current.account
  const allAdmins = await getCachedAdminAccounts()

  const adminDirectory = allAdmins
    .filter((a) => a.loginId !== me.loginId)
    .map((a) => ({
      id: a.loginId,
      name: a.displayName,
      role: roleShort(a.role),
      fullRole: a.role,
      parentMainId: a.managerLoginId,
    }))
    .sort((a, b) => {
      if (me.role === 'sub_admin') {
        if (a.id === me.managerLoginId) return -1
        if (b.id === me.managerLoginId) return 1
      }
      const rank = { main: 0, sub: 1 } as Record<string, number>
      const ra = rank[a.role] ?? 9
      const rb = rank[b.role] ?? 9
      if (ra !== rb) return ra - rb
      return a.name.localeCompare(b.name)
    })

  // Main Admin is top-level and sees all schools; Sub Admin sees schools they submitted
  const visibleSchools: typeof portalSchools.$inferSelect[] = me.role === 'main_admin'
    ? await getCachedAllSchools()
    : await getCachedSchoolsRequestedBy(me.loginId)

  const schoolIds = visibleSchools.map((s) => s.schoolId)
  const schoolDataRows = await getCachedSchoolDataRows(schoolIds)
  const dataBySchool = new Map(schoolDataRows.map((r) => [r.schoolId, (r.data ?? {}) as Rec]))

  const ym = currentMonthKey()
  const schoolSummaries: Record<string, unknown> = {}
  for (const s of visibleSchools) {
    const d = dataBySchool.get(s.schoolId) || {}
    const students = Array.isArray(d.students) ? (d.students as Rec[]) : []
    const teachers = Array.isArray(d.teachers) ? (d.teachers as Rec[]) : []
    const classes = Array.isArray(d.classes) ? (d.classes as Rec[]) : []
    const ex = (d.extras && typeof d.extras === 'object' ? (d.extras as Rec) : {}) as Rec
    const pricing = normalizeSchoolPricing(ex.schoolPricing)
    const calc = computeMonthlySubscriptionAmount(pricing, students.length)
    const subs = Array.isArray(ex.subscription) ? (ex.subscription as Rec[]) : []
    const currSub = subs.find((item) => item.month === ym) || null
    schoolSummaries[s.schoolId] = {
      studentCount: students.length,
      teacherCount: teachers.length,
      classCount: classes.length,
      pricing,
      calculatedMonthlyAmount: calc.amount,
      planLabel: calc.planLabel,
      currentMonth: ym,
      currentMonthLabel: monthLabel(ym),
      currentMonthStatus: currSub ? String(currSub.status || 'due') : 'due',
      currentMonthPaidAt: currSub?.paidAt ? String(currSub.paidAt) : '',
    }
  }

  const adminMessages = store.adminMessages.filter(
    (m) => m.senderId === me.loginId || m.targetId === me.loginId,
  )
  const adminNotifications = store.adminNotifications.filter(
    (n) => n.recipientId === me.loginId,
  )

  const rzpCreds = getAdminRazorpayCredentials(store as unknown as Rec)

  const schoolCountByDb = new Map<string, number>()
  for (const s of visibleSchools) {
    const key = String((s as { databaseId?: string | null }).databaseId || DEFAULT_DATABASE_ID)
    schoolCountByDb.set(key, (schoolCountByDb.get(key) || 0) + 1)
  }
  const databases = [getDefaultDatabase(), ...store.databases].map((db) => ({
    id: db.id,
    name: db.name,
    mongoDbName: db.mongoDbName,
    createdAt: db.createdAt,
    createdBy: db.createdBy,
    isDefault: db.id === DEFAULT_DATABASE_ID,
    schoolCount: schoolCountByDb.get(db.id) || 0,
  }))

  return NextResponse.json(
    {
      branding: store.branding,
      secureFolderSummary: sanitizeSecureSummary(store),
      razorpayGateway: {
        configured: Boolean(rzpCreds.keyId && rzpCreds.keySecret),
        mode: rzpCreds.mode,
        source: rzpCreds.source,
        keyIdMask: maskRazorpayKeyId(rzpCreds.keyId),
      },
      databases,
      adminDirectory,
      adminMessages,
      adminNotifications,
      schoolSummaries,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

async function handlePOST(request: Request) {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  }
  const me = current.account
  if (!ADMIN_ROLES.includes(me.role as (typeof ADMIN_ROLES)[number])) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  }

  let body: Rec
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const action = text(body.action, 60)
  const now = new Date().toISOString()

  if (action === 'unlock-secure-folder') {
    if (me.role !== 'main_admin') {
      return NextResponse.json({ error: 'Only Main Admin can open the Admin Secure Folder.' }, { status: 403 })
    }
    const pass = text(body.password, 120)
    const store = await getPlatformStore()
    const ok = await verifyAdminSecurePassword(store, pass)
    if (!ok) return NextResponse.json({ error: 'Incorrect Secure Folder password.' }, { status: 403 })
    return NextResponse.json(
      { unlocked: true, secureFolder: sanitizeSecureSummary(store) },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (action === 'save-secure-folder') {
    if (me.role !== 'main_admin') {
      return NextResponse.json({ error: 'Only Main Admin can update Admin Secure Folder.' }, { status: 403 })
    }
    const pass = text(body.securePassword || body.password, 120)
    try {
      let summary: ReturnType<typeof sanitizeSecureSummary> | null = null
      let savedBranding: { companyName: string; logoUrl: string } | null = null
      await db.transaction(async (tx) => {
        await tx.insert(portalSchoolData).values({ schoolId: PLATFORM_ID, data: {} }).onConflictDoNothing()
        const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, PLATFORM_ID)).for('update')
        const store = normalizePlatform(row?.data as Rec | undefined)
        const ok = await verifyAdminSecurePassword(store, pass)
        if (!ok) throw new Error('Secure Folder verification expired. Unlock it again.')

        const companyName = text(body.companyName, 80) || 'EduSphere'
        const logoUrl = body.clearLogo ? '' : (typeof body.logoUrl === 'string' ? safeLogoUrl(body.logoUrl) : store.branding.logoUrl)
        const mobile = text(body.mobile, 30)
        const upiId = text(body.upiId, 120)
        if (upiId && !/^[a-zA-Z0-9._-]{2,80}@[a-zA-Z0-9.-]{2,40}$/.test(upiId)) {
          throw new Error('Enter a valid UPI ID (e.g., company@upi).')
        }
        const paymentQrUrl = body.clearPaymentQr
          ? ''
          : (typeof body.paymentQrUrl === 'string' && body.paymentQrUrl.trim()
              ? safeLogoUrl(body.paymentQrUrl)
              : store.secureFolder.paymentQrUrl)
        const paymentGatewayId = text(body.paymentGatewayId, 160)
        const nextSecret = body.clearPaymentSecret
          ? ''
          : (typeof body.paymentGatewaySecret === 'string' && body.paymentGatewaySecret.trim()
              ? body.paymentGatewaySecret.trim().slice(0, 500)
              : (store.secureFolder.paymentGatewaySecret || ''))

        store.branding = { companyName, logoUrl }
        savedBranding = { ...store.branding }
        store.secureFolder = {
          ...(store.secureFolder.passwordHash ? { passwordHash: store.secureFolder.passwordHash } : {}),
          mobile,
          upiId,
          paymentQrUrl,
          paymentGatewayId,
          ...(nextSecret ? { paymentGatewaySecret: nextSecret } : {}),
          updatedAt: now,
          updatedBy: me.displayName,
        }
        summary = sanitizeSecureSummary(store)
        await tx.update(portalSchoolData).set({ data: store as unknown as Rec, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, PLATFORM_ID))
      })
      return NextResponse.json({ ok: true, branding: savedBranding, secureFolder: summary }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not save settings.' }, { status: 400 })
    }
  }

  if (action === 'change-secure-folder-password') {
    if (me.role !== 'main_admin') {
      return NextResponse.json({ error: 'Only Main Admin can change the Secure Folder password.' }, { status: 403 })
    }
    const currentPass = text(body.currentPassword, 120)
    const nextPass = text(body.newPassword, 64)
    if (nextPass.length < 4) {
      return NextResponse.json({ error: 'Password must be at least 4 characters.' }, { status: 400 })
    }
    try {
      await db.transaction(async (tx) => {
        await tx.insert(portalSchoolData).values({ schoolId: PLATFORM_ID, data: {} }).onConflictDoNothing()
        const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, PLATFORM_ID)).for('update')
        const store = normalizePlatform(row?.data as Rec | undefined)
        const ok = await verifyAdminSecurePassword(store, currentPass)
        if (!ok) throw new Error('Current Secure Folder password is incorrect.')
        store.secureFolder.passwordHash = await hashPassword(nextPass)
        store.secureFolder.updatedAt = now
        store.secureFolder.updatedBy = me.displayName
        await tx.update(portalSchoolData).set({ data: store as unknown as Rec, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, PLATFORM_ID))
      })
      return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to update password.' }, { status: 400 })
    }
  }

  if (action === 'add-database') {
    if (me.role !== 'main_admin') {
      return NextResponse.json({ error: 'Only Main Admin can manage databases.' }, { status: 403 })
    }
    const name = text(body.name, 60)
    const requestedMongoName = text(body.mongoDbName, 48).toLowerCase()
    if (name.length < 2) {
      return NextResponse.json({ error: 'Enter a database name (at least 2 characters).' }, { status: 400 })
    }
    let created: PlatformDatabase | null = null
    try {
      await db.transaction(async (tx) => {
        await tx.insert(portalSchoolData).values({ schoolId: PLATFORM_ID, data: {} }).onConflictDoNothing()
        const [row] = await tx
          .select()
          .from(portalSchoolData)
          .where(eq(portalSchoolData.schoolId, PLATFORM_ID))
          .for('update')
        const store = normalizePlatform(row?.data as Rec | undefined)
        const mongoDbName = requestedMongoName || slugifyDatabaseId(name)
        if (!DATABASE_NAME_RE.test(mongoDbName)) {
          throw new Error('MongoDB database name must be 2–48 lowercase letters, numbers, dashes or underscores.')
        }
        if (store.databases.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
          throw new Error(`A database named "${name}" already exists.`)
        }
        const usedMongoNames = new Set([
          getDefaultMongoDbName(),
          ...store.databases.map((d) => d.mongoDbName),
        ])
        if (usedMongoNames.has(mongoDbName)) {
          throw new Error(`MongoDB database "${mongoDbName}" is already assigned.`)
        }
        const usedIds = new Set([DEFAULT_DATABASE_ID, ...store.databases.map((d) => d.id)])
        const baseId = slugifyDatabaseId(name)
        let id = baseId
        let suffix = 2
        while (usedIds.has(id)) {
          id = `${baseId}-${suffix}`
          suffix += 1
        }
        const entry: PlatformDatabase = {
          id,
          name,
          mongoDbName,
          createdAt: now,
          createdBy: me.displayName,
        }
        store.databases = [...store.databases, entry]
        await tx
          .update(portalSchoolData)
          .set({ data: store as unknown as Rec, updatedAt: new Date() })
          .where(eq(portalSchoolData.schoolId, PLATFORM_ID))
        created = entry
      })
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Unable to add database.' },
        { status: 400 },
      )
    }

    const entry = created as PlatformDatabase | null
    if (!entry) {
      return NextResponse.json({ error: 'Unable to add database.' }, { status: 400 })
    }

    let initialized = false
    let warning = ''
    if (process.env.MONGODB_URI?.trim()) {
      try {
        await initializeMongoDatabase(entry.mongoDbName, me.displayName)
        initialized = true
      } catch (error) {
        console.error('[EduSphere] Could not initialize added MongoDB database:', error instanceof Error ? error.message : error)
        warning = `Database "${entry.name}" was saved, but the MongoDB cluster could not initialize it right now.`
      }
    } else {
      warning = `Database "${entry.name}" was saved in local preview mode.`
    }

    return NextResponse.json(
      { ok: true, database: entry, initialized, warning },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (action === 'save-school-pricing' || action === 'send-subscription-reminder') {
    if (me.role !== 'main_admin') {
      return NextResponse.json({ error: 'Only Main Admin can manage school pricing.' }, { status: 403 })
    }
    const schoolId = text(body.schoolId, 100).toLowerCase()
    if (!schoolId || schoolId === PLATFORM_ID) {
      return NextResponse.json({ error: 'Choose a valid school.' }, { status: 400 })
    }
    const [school] = await db.select().from(portalSchools).where(eq(portalSchools.schoolId, schoolId)).limit(1)
    if (!school) return NextResponse.json({ error: 'School not found.' }, { status: 404 })

    const platform = await getPlatformStore()
    try {
      let resultSummary: Rec = {}
      await db.transaction(async (tx) => {
        await tx.insert(portalSchoolData).values({ schoolId, data: {} }).onConflictDoNothing()
        const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, schoolId)).for('update')
        const data = (row?.data ?? {}) as Rec
        const extras = (data.extras && typeof data.extras === 'object' ? { ...(data.extras as Rec) } : {}) as Rec

        if (action === 'save-school-pricing') {
          const mode = body.mode === 'per_student' ? 'per_student' : 'fixed'
          const offerPrice = Math.round(Number(body.offerPrice))
          const perStudentPrice = Math.round(Number(body.perStudentPrice))
          const billingDay = Math.min(28, Math.max(1, Math.round(Number(body.billingDay) || 1)))
          if (mode === 'fixed' && (!Number.isSafeInteger(offerPrice) || offerPrice < 0 || offerPrice > 10_000_000)) {
            throw new Error('Enter a valid monthly offer price in INR.')
          }
          if (mode === 'per_student' && (!Number.isSafeInteger(perStudentPrice) || perStudentPrice < 0 || perStudentPrice > 1_000_000)) {
            throw new Error('Enter a valid per-student price in INR.')
          }
          extras.schoolPricing = {
            mode,
            offerPrice: Number.isSafeInteger(offerPrice) && offerPrice >= 0 ? offerPrice : 4999,
            perStudentPrice: Number.isSafeInteger(perStudentPrice) && perStudentPrice >= 0 ? perStudentPrice : 50,
            billingDay,
            updatedAt: now,
            updatedBy: me.displayName,
          }
        }

        const nextData = { ...data, extras }
        const synced = ensureMonthlySubscriptionAndReminder(
          nextData,
          platform.branding.companyName,
          true,
        )
        await tx
          .update(portalSchoolData)
          .set({ data: { ...data, extras: synced.extras }, updatedAt: new Date() })
          .where(eq(portalSchoolData.schoolId, schoolId))

        resultSummary = {
          pricing: synced.pricing,
          studentCount: synced.studentCount,
          calculatedMonthlyAmount: synced.currentInvoice.amount,
          currentMonthStatus: synced.currentInvoice.status,
        }
      })
      return NextResponse.json({ ok: true, summary: resultSummary }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to save school pricing.' }, { status: 400 })
    }
  }

  if (action === 'send-admin-dm') {
    const targetId = text(body.targetId || body.targetAdminId, 120)
    const messageText = text(body.text, 1200)
    if (!targetId || !messageText) {
      return NextResponse.json({ error: 'Select a recipient and enter a message.' }, { status: 400 })
    }
    if (targetId === me.loginId) {
      return NextResponse.json({ error: 'You cannot send a message to yourself.' }, { status: 400 })
    }
    const [target] = await db
      .select({ loginId: portalAccounts.loginId, displayName: portalAccounts.displayName, role: portalAccounts.role })
      .from(portalAccounts)
      .where(and(eq(portalAccounts.loginId, targetId), inArray(portalAccounts.role, [...ADMIN_ROLES]), eq(portalAccounts.active, true)))
      .limit(1)
    if (!target) {
      return NextResponse.json({ error: 'Recipient admin not found.' }, { status: 404 })
    }

    const threadKey = me.loginId <= target.loginId
      ? `adm:${me.loginId}|${target.loginId}`
      : `adm:${target.loginId}|${me.loginId}`

    await db.transaction(async (tx) => {
      await tx.insert(portalSchoolData).values({ schoolId: PLATFORM_ID, data: {} }).onConflictDoNothing()
      const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, PLATFORM_ID)).for('update')
      const store = normalizePlatform(row?.data as Rec | undefined)
      store.adminMessages.push({
        id: randomUUID(),
        threadKey,
        senderId: me.loginId,
        senderRole: roleShort(me.role),
        senderName: me.displayName,
        targetId: target.loginId,
        targetRole: roleShort(target.role),
        targetName: target.displayName,
        text: messageText,
        createdAt: now,
      })
      if (store.adminMessages.length > 5000) {
        store.adminMessages.splice(0, store.adminMessages.length - 5000)
      }

      // Deduplicate chat notification per thread for recipient so it stays clean & auto-deletes on seen
      store.adminNotifications = store.adminNotifications.filter(
        (n) => !(n.kind === 'chat' && n.recipientId === target.loginId && n.threadKey === threadKey),
      )
      store.adminNotifications.unshift({
        id: randomUUID(),
        kind: 'chat',
        recipientId: target.loginId,
        threadKey,
        senderId: me.loginId,
        senderName: me.displayName,
        senderRole: roleShort(me.role),
        title: `New message from ${me.displayName}`,
        body: messageText.slice(0, 140),
        date: now.slice(0, 10),
        createdAt: now,
        read: false,
      })
      if (store.adminNotifications.length > 2000) store.adminNotifications.length = 2000

      await tx.update(portalSchoolData).set({ data: store as unknown as Rec, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, PLATFORM_ID))
    })

    return NextResponse.json({ ok: true, threadKey }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (action === 'clear-admin-chat-notifications') {
    const threadKey = text(body.threadKey, 200)
    const peerId = text(body.peerId, 120)
    const resolvedKey = threadKey || (peerId
      ? (me.loginId <= peerId ? `adm:${me.loginId}|${peerId}` : `adm:${peerId}|${me.loginId}`)
      : '')
    if (!resolvedKey) return NextResponse.json({ ok: true })

    await db.transaction(async (tx) => {
      await tx.insert(portalSchoolData).values({ schoolId: PLATFORM_ID, data: {} }).onConflictDoNothing()
      const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, PLATFORM_ID)).for('update')
      const store = normalizePlatform(row?.data as Rec | undefined)
      const before = store.adminNotifications.length
      store.adminNotifications = store.adminNotifications.filter(
        (n) => !(n.kind === 'chat' && n.recipientId === me.loginId && n.threadKey === resolvedKey),
      )
      if (store.adminNotifications.length !== before) {
        await tx.update(portalSchoolData).set({ data: store as unknown as Rec, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, PLATFORM_ID))
      }
    })
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  }

  if (action === 'mark-admin-notifications-read') {
    await db.transaction(async (tx) => {
      await tx.insert(portalSchoolData).values({ schoolId: PLATFORM_ID, data: {} }).onConflictDoNothing()
      const [row] = await tx.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, PLATFORM_ID)).for('update')
      const store = normalizePlatform(row?.data as Rec | undefined)
      store.adminNotifications.forEach((n) => {
        if (n.recipientId === me.loginId && n.kind !== 'chat') n.read = true
      })
      await tx.update(portalSchoolData).set({ data: store as unknown as Rec, updatedAt: new Date() }).where(eq(portalSchoolData.schoolId, PLATFORM_ID))
    })
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 })
}

export const GET = guard(handleGET)
export const POST = guard(handlePOST)
