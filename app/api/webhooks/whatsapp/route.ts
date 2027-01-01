import { NextRequest, NextResponse } from 'next/server'
import { getMongoDb } from '@/lib/db/mongodb'
import {
  WHATSAPP_BODY_LIMIT_BYTES,
  extractWhatsAppEvents,
  safeEqualText,
  verifyMetaSignature,
  type InboundWhatsAppMessage,
  type WhatsAppDeliveryStatus,
} from '@/lib/whatsapp-webhook'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token') ?? ''
  const challenge = searchParams.get('hub.challenge') ?? ''
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim() ?? ''

  if (!verifyToken) {
    console.error('[whatsapp-webhook] WHATSAPP_VERIFY_TOKEN is not configured.')
    return new NextResponse('Verification failed', { status: 403, headers: NO_STORE_HEADERS })
  }

  if (mode === 'subscribe' && challenge && safeEqualText(token, verifyToken)) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { ...NO_STORE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  return new NextResponse('Verification failed', { status: 403, headers: NO_STORE_HEADERS })
}

async function persistEvents(
  messages: InboundWhatsAppMessage[],
  statuses: WhatsAppDeliveryStatus[],
): Promise<void> {
  const database = await getMongoDb()
  const receivedAt = new Date()

  if (messages.length > 0) {
    const ops = messages.map((message) => ({
      updateOne: {
        filter: { messageId: message.messageId },
        update: { $setOnInsert: { ...message, direction: 'inbound', receivedAt } },
        upsert: true,
      },
    }))
    await database.collection('portal_whatsapp_messages').bulkWrite(ops, { ordered: false })
  }

  if (statuses.length > 0) {
    const ops = statuses.map((status) => ({
      updateOne: {
        filter: { messageId: status.messageId, status: status.status },
        update: { $setOnInsert: { ...status, receivedAt } },
        upsert: true,
      },
    }))
    await database.collection('portal_whatsapp_statuses').bulkWrite(ops, { ordered: false })
  }
}

export async function POST(request: NextRequest) {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim() ?? ''
  if (!appSecret) {
    console.error('[whatsapp-webhook] WHATSAPP_APP_SECRET is not configured; rejecting event.')
    return NextResponse.json({ error: 'Webhook not configured.' }, { status: 503, headers: NO_STORE_HEADERS })
  }

  const declaredLength = Number(request.headers.get('content-length') ?? '')
  if (Number.isFinite(declaredLength) && declaredLength > WHATSAPP_BODY_LIMIT_BYTES) {
    return NextResponse.json({ error: 'Payload too large.' }, { status: 413, headers: NO_STORE_HEADERS })
  }

  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody, 'utf8') > WHATSAPP_BODY_LIMIT_BYTES) {
    return NextResponse.json({ error: 'Payload too large.' }, { status: 413, headers: NO_STORE_HEADERS })
  }

  const signature = request.headers.get('x-hub-signature-256')
  if (!verifyMetaSignature(rawBody, signature, appSecret)) {
    console.warn('[whatsapp-webhook] Rejected event with invalid signature.')
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 403, headers: NO_STORE_HEADERS })
  }

  let payload: unknown
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400, headers: NO_STORE_HEADERS })
  }

  const { messages, statuses } = extractWhatsAppEvents(payload)

  if (messages.length > 0 || statuses.length > 0) {
    console.info(
      `[whatsapp-webhook] Verified event with ${messages.length} message(s) and ${statuses.length} status update(s).`,
    )
    try {
      await persistEvents(messages, statuses)
    } catch (error) {
      console.error(
        '[whatsapp-webhook] Failed to store verified event:',
        error instanceof Error ? error.message : error,
      )
    }
  }

  return NextResponse.json({ received: true }, { status: 200, headers: NO_STORE_HEADERS })
}
