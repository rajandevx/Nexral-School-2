import { createHmac, timingSafeEqual } from 'node:crypto'

export type RazorpayMode = 'test' | 'live' | 'custom' | 'unconfigured'

export type SchoolRazorpayCreds = {
  keyId: string
  keySecret: string
  mode: RazorpayMode
  source: 'secure-folder' | 'env' | 'none'
}

export function detectRazorpayMode(keyId: string): RazorpayMode {
  const id = keyId.trim()
  if (!id) return 'unconfigured'
  if (id.startsWith('rzp_test_')) return 'test'
  if (id.startsWith('rzp_live_')) return 'live'
  return 'custom'
}

export function maskRazorpayKeyId(keyId: string): string {
  const s = keyId.trim()
  if (!s) return ''
  if (s.length <= 12) return `${s.slice(0, 4)}••••`
  return `${s.slice(0, 9)}••••${s.slice(-4)}`
}

export function getSchoolRazorpayCredentials(schoolData: Record<string, unknown> | undefined): SchoolRazorpayCreds {
  const extras = schoolData?.extras && typeof schoolData.extras === 'object'
    ? (schoolData.extras as Record<string, unknown>)
    : null
  const sf = extras?.secureFolder && typeof extras.secureFolder === 'object'
    ? (extras.secureFolder as Record<string, unknown>)
    : null

  const dbKeyId = typeof sf?.paymentGatewayId === 'string' ? sf.paymentGatewayId.trim() : ''
  const dbKeySecret = typeof sf?.paymentGatewayKey === 'string' ? sf.paymentGatewayKey.trim() : ''

  if (dbKeyId && dbKeySecret) {
    return {
      keyId: dbKeyId,
      keySecret: dbKeySecret,
      mode: detectRazorpayMode(dbKeyId),
      source: 'secure-folder',
    }
  }

  const envKeyId = (process.env.RAZORPAY_KEY_ID || '').trim()
  const envKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim()
  if (envKeyId && envKeySecret) {
    return {
      keyId: envKeyId,
      keySecret: envKeySecret,
      mode: detectRazorpayMode(envKeyId),
      source: 'env',
    }
  }

  return { keyId: '', keySecret: '', mode: 'unconfigured', source: 'none' }
}

export function getAdminRazorpayCredentials(platformData: Record<string, unknown> | undefined): SchoolRazorpayCreds {
  const sf = platformData?.secureFolder && typeof platformData.secureFolder === 'object'
    ? (platformData.secureFolder as Record<string, unknown>)
    : null

  const dbKeyId = typeof sf?.paymentGatewayId === 'string' ? sf.paymentGatewayId.trim() : ''
  const dbKeySecret = typeof sf?.paymentGatewaySecret === 'string' ? sf.paymentGatewaySecret.trim() : ''

  if (dbKeyId && dbKeySecret) {
    return {
      keyId: dbKeyId,
      keySecret: dbKeySecret,
      mode: detectRazorpayMode(dbKeyId),
      source: 'secure-folder',
    }
  }

  const envKeyId = (process.env.RAZORPAY_KEY_ID || '').trim()
  const envKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim()
  if (envKeyId && envKeySecret) {
    return {
      keyId: envKeyId,
      keySecret: envKeySecret,
      mode: detectRazorpayMode(envKeyId),
      source: 'env',
    }
  }

  return { keyId: '', keySecret: '', mode: 'unconfigured', source: 'none' }
}

export function verifyRazorpaySignature(params: {
  orderId: string
  paymentId: string
  signature: string
  keySecret: string
}): boolean {
  const { orderId, paymentId, signature, keySecret } = params
  if (!orderId || !paymentId || !signature || !keySecret) return false
  const expectedHex = createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  const a = Buffer.from(expectedHex, 'utf8')
  const b = Buffer.from(signature.trim(), 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function callRazorpayApi<T = Record<string, unknown>>(params: {
  path: string
  method?: 'GET' | 'POST'
  keyId: string
  keySecret: string
  body?: Record<string, unknown>
}): Promise<{ ok: boolean; status: number; data: T & { error?: { description?: string; code?: string } } }> {
  const { path, method = 'GET', keyId, keySecret, body } = params
  if (!path.startsWith('/v1/') || path.includes('..') || path.includes('://')) {
    throw new Error('Invalid Razorpay API path.')
  }
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`, 'utf8').toString('base64')}`
  const response = await fetch(`https://api.razorpay.com${path}`, {
    method,
    headers: {
      Authorization: authHeader,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: 'no-store',
  })
  const data = await response.json().catch(() => ({}))
  return { ok: response.ok, status: response.status, data }
}
