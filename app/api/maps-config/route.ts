import { NextResponse } from 'next/server'
import { guard } from '@/lib/api-guard'
import { getPortalSession } from '@/lib/portal-auth'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

async function handleGET() {
  const session = await getPortalSession()
  if (!session?.account) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }
  const apiKey = (process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '').trim()
  return NextResponse.json(
    { configured: Boolean(apiKey), apiKey },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export const GET = guard(handleGET)
