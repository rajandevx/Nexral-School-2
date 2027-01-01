import { eq } from 'drizzle-orm'
import { guard } from '@/lib/api-guard'
import { NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { db } from '@/lib/db'
import { portalSchoolData } from '@/lib/db/schema'
import { getPortalSession } from '@/lib/portal-auth'

export const runtime = 'nodejs'
export const preferredRegion = 'bom1'
export const dynamic = 'force-dynamic'

const MAX_FILE_BYTES = 4 * 1024 * 1024
const MAX_ROWS = 200
const ALLOWED_EXTENSIONS = /\.(xlsx|xls|csv)$/i

const text = (v: unknown, max = 500) =>
  typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' ? String(v).trim().slice(0, max) : ''

function detectMcqColumns(header: string[]) {
  const cols = { question: -1, optA: -1, optB: -1, optC: -1, optD: -1, correct: -1, marks: -1 }
  header.forEach((cell, idx) => {
    const label = String(cell || '').trim().toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ')
    if (!label) return
    if (cols.question === -1 && /\b(question|prompt|mcq|q)\b/.test(label)) { cols.question = idx; return }
    if (cols.optA === -1 && (label === 'a' || /\boption\s*a\b|\bopt\s*a\b|\bchoice\s*a\b/.test(label))) { cols.optA = idx; return }
    if (cols.optB === -1 && (label === 'b' || /\boption\s*b\b|\bopt\s*b\b|\bchoice\s*b\b/.test(label))) { cols.optB = idx; return }
    if (cols.optC === -1 && (label === 'c' || /\boption\s*c\b|\bopt\s*c\b|\bchoice\s*c\b/.test(label))) { cols.optC = idx; return }
    if (cols.optD === -1 && (label === 'd' || /\boption\s*d\b|\bopt\s*d\b|\bchoice\s*d\b/.test(label))) { cols.optD = idx; return }
    if (cols.correct === -1 && /\b(correct|answer|ans|key)\b/.test(label)) { cols.correct = idx; return }
    if (cols.marks === -1 && /\b(mark|marks|score|points)\b/.test(label)) { cols.marks = idx; return }
  })
  return cols
}

function parseCorrectIndex(raw: string, options: string[]): number {
  const val = raw.trim()
  if (!val) return 0
  const upper = val.toUpperCase()
  const letterIdx = ['A', 'B', 'C', 'D', 'E', 'F'].indexOf(upper)
  if (letterIdx >= 0 && letterIdx < options.length) return letterIdx
  const optMatch = /^OPTION\s*([A-F])$/i.exec(upper)
  if (optMatch) {
    const idx = ['A', 'B', 'C', 'D', 'E', 'F'].indexOf(optMatch[1])
    if (idx >= 0 && idx < options.length) return idx
  }
  const num = Number(val)
  if (Number.isInteger(num) && num >= 1 && num <= options.length) return num - 1
  const textIdx = options.findIndex((o) => o.toLowerCase() === val.toLowerCase())
  return textIdx >= 0 ? textIdx : 0
}

async function handlePOST(request: Request) {
  const current = await getPortalSession()
  if (!current || current.account.mustChangePassword || !current.account.schoolId) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 403 })
  }
  if (!['teacher', 'principal'].includes(current.account.role)) {
    return NextResponse.json({ error: 'Only teachers and principals can upload MCQs.' }, { status: 403 })
  }
  if (current.account.role === 'teacher') {
    const [stored] = await db.select().from(portalSchoolData).where(eq(portalSchoolData.schoolId, current.account.schoolId)).limit(1)
    const teachers = Array.isArray((stored?.data as Record<string, unknown> | undefined)?.teachers)
      ? ((stored!.data as Record<string, unknown>).teachers as Record<string, unknown>[])
      : []
    if (teachers.find((t) => t.id === current.account.loginId)?.locked) {
      return NextResponse.json({ error: 'Your profile is locked by the Principal. Only Console chat with the Principal works.' }, { status: 403 })
    }
  }
  const contentType = request.headers.get('content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    return NextResponse.json({ error: 'Upload an Excel or CSV file.' }, { status: 400 })
  }
  const formData = await request.formData()
  const file = formData.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Please select a spreadsheet file.' }, { status: 400 })
  if (!ALLOWED_EXTENSIONS.test(file.name)) return NextResponse.json({ error: 'Supported formats: .xlsx, .xls, or .csv.' }, { status: 400 })
  if (file.size === 0 || file.size > MAX_FILE_BYTES) return NextResponse.json({ error: 'File must be between 1 byte and 4 MB.' }, { status: 400 })

  const buf = Buffer.from(await file.arrayBuffer())
  let wb: XLSX.WorkBook
  try {
    wb = XLSX.read(buf, { type: 'buffer' })
  } catch {
    return NextResponse.json({ error: 'Could not read that spreadsheet. Verify the file format and try again.' }, { status: 400 })
  }
  const firstSheet = wb.SheetNames[0]
  if (!firstSheet) return NextResponse.json({ error: 'No sheet found in file.' }, { status: 400 })
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[firstSheet], { header: 1, defval: '' })
  const nonEmpty = matrix.filter((r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== ''))
  if (!nonEmpty.length) return NextResponse.json({ error: 'The spreadsheet is empty.' }, { status: 400 })

  const firstHeader = (nonEmpty[0] as unknown[]).map((c) => String(c ?? ''))
  const detected = detectMcqColumns(firstHeader)
  const hasHeader = detected.question !== -1 && (detected.optA !== -1 || detected.optB !== -1)
  const cols = hasHeader
    ? detected
    : { question: 0, optA: 1, optB: 2, optC: 3, optD: 4, correct: 5, marks: 6 }
  const dataRows = (hasHeader ? nonEmpty.slice(1) : nonEmpty).slice(0, MAX_ROWS)

  const items = dataRows.map((raw) => {
    const row = Array.isArray(raw) ? raw : []
    const qText = text(row[cols.question], 1000)
    const opts = [cols.optA, cols.optB, cols.optC, cols.optD]
      .filter((i) => i >= 0)
      .map((i) => text(row[i], 240))
      .filter(Boolean)
    const correctRaw = cols.correct >= 0 ? text(row[cols.correct], 100) : 'A'
    const marksRaw = cols.marks >= 0 ? Number(row[cols.marks]) : 1
    const marks = Number.isFinite(marksRaw) && marksRaw >= 1 && marksRaw <= 100 ? Math.round(marksRaw) : 1
    const valid = Boolean(qText && opts.length >= 2)
    return {
      kind: 'mcq',
      question: qText,
      options: opts,
      correctIndex: parseCorrectIndex(correctRaw, opts),
      marks,
      valid,
      reason: valid ? '' : !qText ? 'Missing question text' : 'Need at least 2 options',
    }
  })

  return NextResponse.json({ items }, { headers: { 'Cache-Control': 'no-store' } })
}

export const POST = guard(handlePOST)
