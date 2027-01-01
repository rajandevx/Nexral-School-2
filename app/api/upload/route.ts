import { guard } from '@/lib/api-guard'
import { NextResponse } from 'next/server'
import { insertMediaBlob, readMediaBlob } from '@/lib/db'
import { getPortalSession } from '@/lib/portal-auth'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const MAX_IMAGE_SIZE = 1_500_000
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png'])
const ALLOWED_IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg'])

function detectImageMime(bytes: Uint8Array): 'image/png' | 'image/jpeg' | null {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  return null
}

async function handleGET(request: Request) {
  const pathname = new URL(request.url).searchParams.get('pathname')
  if (!pathname || !pathname.startsWith('school-media/')) {
    return NextResponse.json({ error: 'Image not found.' }, { status: 404 })
  }

  const entry = await readMediaBlob(pathname)
  if (!entry) return new NextResponse('Image not found.', { status: 404 })
  return new NextResponse(Buffer.from(entry.data), {
    headers: {
      'Content-Type': entry.contentType ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

async function handlePOST(request: Request) {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword) {
    return NextResponse.json({ error: 'Sign in to upload images.' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid upload form.' }, { status: 400 })
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Choose an image to upload.' }, { status: 400 })
  }
  const ext = String(file.name || '').split('.').pop()?.toLowerCase() || ''
  if (
    !ALLOWED_IMAGE_TYPES.has((file.type || '').toLowerCase()) ||
    (ext && !ALLOWED_IMAGE_EXTS.has(ext)) ||
    file.size === 0 ||
    file.size > MAX_IMAGE_SIZE
  ) {
    return NextResponse.json(
      { error: 'Only PNG, JPG, or JPEG images smaller than 1.5 MB are allowed.' },
      { status: 400 },
    )
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const detectedMime = detectImageMime(bytes)
  if (!detectedMime) {
    return NextResponse.json(
      { error: 'Invalid image file. Only genuine PNG, JPG, or JPEG images are allowed.' },
      { status: 400 },
    )
  }

  const pathname = `school-media/${crypto.randomUUID()}`
  await insertMediaBlob({
    pathname,
    data: bytes,
    contentType: detectedMime,
    uploadedBy: current.account.loginId,
  })
  const url = `/api/upload?pathname=${encodeURIComponent(pathname)}`
  return NextResponse.json({ url })
}
export const GET = guard(handleGET)
export const POST = guard(handlePOST)
