import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const WHATSAPP_BODY_LIMIT_BYTES = 1024 * 1024

export type InboundWhatsAppMessage = {
  messageId: string
  from: string
  contactName: string
  phoneNumberId: string
  displayPhoneNumber: string
  type: string
  text: string
  timestamp: Date | null
}

export type WhatsAppDeliveryState = 'sent' | 'delivered' | 'read' | 'failed'

export type WhatsAppDeliveryStatus = {
  messageId: string
  status: WhatsAppDeliveryState
  recipientId: string
  error: string
  timestamp: Date | null
}

const MAX_ENTRIES = 50
const MAX_EVENTS = 200
const TEXT_LIMIT = 4096
const DELIVERY_STATES = new Set<WhatsAppDeliveryState>(['sent', 'delivered', 'read', 'failed'])

type Rec = Record<string, unknown>

const asRecord = (value: unknown): Rec | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Rec) : null

const cleanText = (value: unknown, max: number): string => {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max)
}

const cleanPhone = (value: unknown): string => cleanText(value, 32).replace(/[^0-9]/g, '').slice(0, 32)

const cleanType = (value: unknown): string => {
  const raw = cleanText(value, 32).toLowerCase()
  return /^[a-z_]{1,32}$/.test(raw) ? raw : 'unknown'
}

function toDate(value: unknown): Date | null {
  const raw =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value.trim())
        : Number.NaN
  if (!Number.isFinite(raw) || raw <= 0) return null
  const ms = raw > 1e12 ? raw : raw * 1000
  const date = new Date(ms)
  const year = date.getUTCFullYear()
  if (Number.isNaN(date.getTime()) || year < 2000 || year > 2100) return null
  return date
}

function safeEqualText(a: string, b: string): boolean {
  const left = createHash('sha256').update(a, 'utf8').digest()
  const right = createHash('sha256').update(b, 'utf8').digest()
  return timingSafeEqual(left, right)
}

export { safeEqualText }

export function verifyMetaSignature(rawBody: string, signatureHeader: string | null, appSecret: string): boolean {
  if (!rawBody || !signatureHeader || !appSecret) return false
  const provided = signatureHeader.trim()
  if (!provided.toLowerCase().startsWith('sha256=')) return false
  const providedHex = provided.slice(7).toLowerCase()
  if (!/^[a-f0-9]{64}$/.test(providedHex)) return false

  const expectedHex = createHmac('sha256', appSecret).update(rawBody, 'utf8').digest('hex')
  const providedBuf = Buffer.from(providedHex, 'hex')
  const expectedBuf = Buffer.from(expectedHex, 'hex')
  return providedBuf.length === expectedBuf.length && timingSafeEqual(providedBuf, expectedBuf)
}

function messageText(message: Rec, type: string): string {
  if (type === 'text') return cleanText(asRecord(message.text)?.body, TEXT_LIMIT)
  if (type === 'button') return cleanText(asRecord(message.button)?.text, TEXT_LIMIT)
  if (type === 'interactive') {
    const interactive = asRecord(message.interactive)
    const reply = asRecord(interactive?.button_reply) ?? asRecord(interactive?.list_reply)
    return cleanText(reply?.title, TEXT_LIMIT)
  }
  return ''
}

export function extractWhatsAppEvents(payload: unknown): {
  messages: InboundWhatsAppMessage[]
  statuses: WhatsAppDeliveryStatus[]
} {
  const messages: InboundWhatsAppMessage[] = []
  const statuses: WhatsAppDeliveryStatus[] = []
  const root = asRecord(payload)
  if (!root || root.object !== 'whatsapp_business_account' || !Array.isArray(root.entry)) {
    return { messages, statuses }
  }

  const seenMessageIds = new Set<string>()

  for (const rawEntry of root.entry.slice(0, MAX_ENTRIES)) {
    const entry = asRecord(rawEntry)
    const changes = entry && Array.isArray(entry.changes) ? entry.changes : []

    for (const rawChange of changes.slice(0, MAX_EVENTS)) {
      const change = asRecord(rawChange)
      if (!change || change.field !== 'messages') continue
      const value = asRecord(change.value)
      if (!value) continue

      const metadata = asRecord(value.metadata)
      const phoneNumberId = cleanText(metadata?.phone_number_id, 64)
      const displayPhoneNumber = cleanText(metadata?.display_phone_number, 32)

      const contactNames = new Map<string, string>()
      if (Array.isArray(value.contacts)) {
        for (const rawContact of value.contacts.slice(0, MAX_EVENTS)) {
          const contact = asRecord(rawContact)
          const waId = cleanPhone(contact?.wa_id)
          if (!waId) continue
          contactNames.set(waId, cleanText(asRecord(contact?.profile)?.name, 120))
        }
      }

      if (Array.isArray(value.messages)) {
        for (const rawMessage of value.messages.slice(0, MAX_EVENTS)) {
          if (messages.length >= MAX_EVENTS) break
          const message = asRecord(rawMessage)
          const messageId = cleanText(message?.id, 128)
          if (!message || !messageId || seenMessageIds.has(messageId)) continue
          seenMessageIds.add(messageId)
          const type = cleanType(message.type)
          const from = cleanPhone(message.from)
          messages.push({
            messageId,
            from,
            contactName: contactNames.get(from) ?? '',
            phoneNumberId,
            displayPhoneNumber,
            type,
            text: messageText(message, type),
            timestamp: toDate(message.timestamp),
          })
        }
      }

      if (Array.isArray(value.statuses)) {
        for (const rawStatus of value.statuses.slice(0, MAX_EVENTS)) {
          if (statuses.length >= MAX_EVENTS) break
          const status = asRecord(rawStatus)
          const messageId = cleanText(status?.id, 128)
          const state = cleanText(status?.status, 16).toLowerCase()
          if (!messageId || !DELIVERY_STATES.has(state as WhatsAppDeliveryState)) continue
          const errors = Array.isArray(status?.errors) ? status.errors : []
          const firstError = asRecord(errors[0])
          statuses.push({
            messageId,
            status: state as WhatsAppDeliveryState,
            recipientId: cleanPhone(status?.recipient_id),
            error: cleanText(firstError?.title ?? firstError?.message, 240),
            timestamp: toDate(status?.timestamp),
          })
        }
      }
    }
  }

  return { messages, statuses }
}
