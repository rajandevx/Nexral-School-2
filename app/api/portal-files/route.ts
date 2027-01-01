import { guard } from '@/lib/api-guard'
import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db, insertPortalFile, readPortalFile } from '@/lib/db'
import { portalSchoolData } from '@/lib/db/schema'
import { getPortalSession } from '@/lib/portal-auth'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const MAX_BYTES = 4_000_000
const PLATFORM_SCHOOL_ID = '__platform__'
const ALLOWED: Record<string, 'image' | 'pdf'> = {
  'image/jpeg': 'image',
  'image/jpg': 'image',
  'image/png': 'image',
  'application/pdf': 'pdf',
}
const ALLOWED_IMAGE_EXT = new Set(['png', 'jpg', 'jpeg'])
const ALLOWED_ALL_EXT = new Set(['png', 'jpg', 'jpeg', 'pdf'])

function detectFileSignature(bytes: Buffer): 'png' | 'jpeg' | 'pdf' | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return 'png'
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpeg'
  }
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return 'pdf'
  }
  return null
}

const UPLOADERS = ['principal', 'teacher', 'librarian', 'accountant', 'student']
const ADMIN_UPLOADERS = ['main_admin', 'sub_admin']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Uploaded files are immutable (each upload gets a new UUID), so keep recent
// blobs in process memory to avoid a database round-trip on every image view.
type CachedPortalFile = { name: string; contentType: string; data: Buffer; expiresAt: number }
const fileCacheGlobal = globalThis as typeof globalThis & { __portalFileCache?: Map<string, CachedPortalFile> }
const FILE_CACHE_TTL_MS = 5 * 60_000
const FILE_CACHE_MAX_ENTRIES = 80

function getFileCache() {
  if (!fileCacheGlobal.__portalFileCache) fileCacheGlobal.__portalFileCache = new Map()
  return fileCacheGlobal.__portalFileCache
}

async function loadPortalFileCached(id: string, schoolId: string) {
  const cache = getFileCache()
  const key = `${schoolId}:${id}`
  const hit = cache.get(key)
  if (hit && Date.now() < hit.expiresAt) {
    cache.delete(key)
    cache.set(key, hit)
    return hit
  }
  if (hit) cache.delete(key)
  const file = await readPortalFile(id, schoolId)
  if (!file) return null
  const entry: CachedPortalFile = {
    name: file.name,
    contentType: file.contentType,
    data: Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data),
    expiresAt: Date.now() + FILE_CACHE_TTL_MS,
  }
  cache.set(key, entry)
  if (cache.size > FILE_CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  return entry
}

async function handleGET(request: Request) {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!UUID.test(id)) return NextResponse.json({ error: 'File not found.' }, { status: 404 })

  const platformFile = await loadPortalFileCached(id, PLATFORM_SCHOOL_ID)
  if (platformFile && String(platformFile.contentType || '').startsWith('image/')) {
    const safeName = String(platformFile.name).replace(/[^\w.\- ]+/g, '_')
    return new NextResponse(new Uint8Array(platformFile.data), {
      headers: {
        'Content-Type': platformFile.contentType,
        'Content-Disposition': `inline; filename="${safeName}"`,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  const current = await getPortalSession()
  if (!current?.account.schoolId) return NextResponse.json({ error: 'Sign in to view this file.' }, { status: 401 })
  const file = await loadPortalFileCached(id, current.account.schoolId)
  if (!file) return NextResponse.json({ error: 'File not found.' }, { status: 404 })
  const safeName = String(file.name).replace(/[^\w.\- ]+/g, '_')
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      'Content-Type': file.contentType,
      'Content-Disposition': `inline; filename="${safeName}"`,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

async function handlePOST(request: Request) {
  const current = await getPortalSession()
  const account = current?.account
  if (!account || account.mustChangePassword) {
    return NextResponse.json({ error: 'Your role cannot upload files.' }, { status: 403 })
  }
  const isAdmin = ADMIN_UPLOADERS.includes(account.role)
  if (!isAdmin && (!account.schoolId || !UPLOADERS.includes(account.role))) {
    return NextResponse.json({ error: 'Your role cannot upload files.' }, { status: 403 })
  }
  if (account.role === 'teacher' && account.schoolId) {
    const [stored] = await db.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, account.schoolId)).limit(1)
    const teachers = Array.isArray((stored?.data as Record<string, unknown> | undefined)?.teachers)
      ? ((stored!.data as Record<string, unknown>).teachers as Record<string, unknown>[])
      : []
    if (teachers.find((t) => t.id === account.loginId)?.locked) {
      return NextResponse.json({ error: 'Your profile is locked by the Principal. Only Console chat with the Principal works.' }, { status: 403 })
    }
  }
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid upload.' }, { status: 400 })
  }
  const file = form.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a file to upload.' }, { status: 400 })
  const imageOnly = form.get('imageOnly') === '1' || isAdmin || account.role === 'student'
  const rawType = String(file.type || '').toLowerCase()
  const rawExt = (file.name || '').includes('.') ? String(file.name).split('.').pop()!.toLowerCase().trim() : ''

  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File must be non-empty and under 4 MB.' }, { status: 400 })
  }
  if (rawExt && !(imageOnly ? ALLOWED_IMAGE_EXT : ALLOWED_ALL_EXT).has(rawExt)) {
    return NextResponse.json(
      { error: imageOnly ? 'Only .png, .jpg, or .jpeg image files are allowed.' : 'Only .png, .jpg, .jpeg, or .pdf files are allowed.' },
      { status: 400 },
    )
  }
  if (rawType && !ALLOWED[rawType]) {
    return NextResponse.json(
      { error: imageOnly ? 'Only .png, .jpg, or .jpeg image files are allowed.' : 'Only .png, .jpg, .jpeg, or .pdf files are allowed.' },
      { status: 400 },
    )
  }

  const bytes = Buffer.from(await file.arrayBuffer())
  const sig = detectFileSignature(bytes)
  if (!sig) {
    return NextResponse.json(
      { error: imageOnly ? 'Only valid PNG, JPG, or JPEG images (under 4 MB) are allowed.' : 'Only valid PNG, JPG, JPEG, or PDF files (under 4 MB) are allowed.' },
      { status: 400 },
    )
  }
  if (imageOnly && sig === 'pdf') {
    return NextResponse.json({ error: 'Only PNG, JPG, or JPEG image files are allowed here.' }, { status: 400 })
  }
  const canonicalType = sig === 'png' ? 'image/png' : sig === 'jpeg' ? 'image/jpeg' : 'application/pdf'
  const kind: 'image' | 'pdf' = sig === 'pdf' ? 'pdf' : 'image'
  const fallbackExt = sig === 'png' ? 'png' : sig === 'jpeg' ? 'jpg' : 'pdf'
  const name = (file.name || `${kind === 'pdf' ? 'document' : 'image'}.${fallbackExt}`).slice(0, 120)
  const targetSchoolId = isAdmin ? PLATFORM_SCHOOL_ID : String(account.schoolId)
  const { id } = await insertPortalFile({
    schoolId: targetSchoolId,
    name,
    contentType: canonicalType,
    size: bytes.length,
    data: bytes,
    uploadedBy: account.loginId,
  })
  return NextResponse.json({ id, url: `/api/portal-files?id=${id}`, name, kind })
}

export const GET = guard(handleGET)
export const POST = guard(handlePOST)
