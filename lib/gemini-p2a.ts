import { GoogleGenAI } from '@google/genai'

export interface AvailableClassOption {
  id: string
  name: string
  section: string
  academicSession?: string
}

export interface ExtractedStudentDetails {
  name: string
  matchedClassId: string
  extractedClassName: string
  extractedSection: string
  adm: string
  rollNo: string
  fatherName: string
  motherName: string
  gender: 'male' | 'female' | 'other' | ''
  bloodGroup: string
  dob: string
  doj: string
  phone: string
  email: string
  address: string
  vanAssigned: string
  confidenceNote: string
  rawText?: string
}

const ROMAN_TO_NUM: Record<string, string> = {
  i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6',
  vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12',
}

const MONTH_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
}

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

function stripBlankPlaceholders(s: string): string {
  return s
    .replace(/[_]{2,}|\.{3,}|-{3,}|~{2,}|\[\s*\]|\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:.=\-–—|/\\]+|(?:\s+[-–—]+|[:.=|/\\]+)+$/g, '')
    .trim()
}

// OCR text often contains bullets, tick marks, pipes and other glyphs next to real values.
// Field values are cleaned so only readable text is ever filled into the admission form.
export function cleanTextOnly(v: unknown, max = 140): string {
  const raw = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : ''
  if (!raw) return ''
  return raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function cleanMixedText(v: unknown, max = 140): string {
  const raw = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : ''
  if (!raw) return ''
  return raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}\s/\-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function cleanAddressText(v: unknown, max = 320): string {
  const raw = typeof v === 'string' ? v : ''
  if (!raw) return ''
  return raw
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}\s,./\-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/^[\s,./\-]+|[\s,./\-]+$/g, '')
    .trim()
    .slice(0, max)
}

// Single-line forms often run several fields together ("Name Ravi S/O Suresh Mother Name Sita DOB ...").
// Cut a value at the next field keyword so each field receives only its own plain text.
const NEXT_FIELD_KEYWORD_RE =
  /\s(?=(?:student\s+name|father(?:'s|s)?\s*(?:name)?|mother(?:'s|s)?\s*(?:name)?|guardian(?:'s|s)?\s*(?:name)?|parent(?:'s|s)?\s*(?:name)?|date\s+of\s+(?:birth|joining|admission)|birth\s*date|dob|doj|class|section|standard|std|grade|roll|adm(?:ission)?|phone|mobile|contact|e-?mail|address|gender|sex|blood\s*group|transport|conveyance)\b)/gi

function cutAtNextField(value: string): string {
  const s = value || ''
  NEXT_FIELD_KEYWORD_RE.lastIndex = 0
  const m = NEXT_FIELD_KEYWORD_RE.exec(s)
  return m && m.index > 0 ? s.slice(0, m.index) : s
}

function trimClassValue(value: string): string {
  return (value || '').replace(/\s+(?=(?:roll|adm(?:ission)?|phone|mobile|contact|e-?mail|address|gender|sex|blood|dob|doj|date\s+of|father|mother|parent|guardian|transport|conveyance)\b)[\s\S]*$/i, '')
}

function normalizeGradeToken(raw: string): string {
  let s = raw.toLowerCase().trim()
  if (!s) return ''
  // Fix common scan digit/letter swaps inside Roman class grades
  s = s
    .replace(/\b1x\b/g, 'ix')
    .replace(/\blx\b/g, 'ix')
    .replace(/\bx1\b/g, 'xi')
    .replace(/\bx11\b/g, 'xii')
    .replace(/\bv1\b/g, 'vi')
    .replace(/\bv11\b/g, 'vii')
    .replace(/\bv111\b/g, 'viii')
  if (/\bnursery\b/.test(s)) return 'nursery'
  if (/\bl\.?k\.?g\.?\b/.test(s)) return 'lkg'
  if (/\bu\.?k\.?g\.?\b/.test(s)) return 'ukg'
  if (/\bkg\b/.test(s)) return 'kg'
  const numMatch = /\b(1[0-2]|[1-9])(?:st|nd|rd|th)?\b/.exec(s)
  if (numMatch) return numMatch[1]
  const romanMatch = /\b(xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b/.exec(s)
  if (romanMatch && ROMAN_TO_NUM[romanMatch[1]]) return ROMAN_TO_NUM[romanMatch[1]]
  return s.replace(/[^a-z0-9]/g, '')
}

export function matchSchoolClass(
  rawClassName: string,
  rawSection: string,
  classes: AvailableClassOption[],
): string {
  if (!classes.length) return ''
  const targetName = normalizeGradeToken(rawClassName)
  const targetSection = rawSection.trim().toLowerCase()
  if (!targetName) return ''

  let bestId = ''
  let bestScore = 0
  for (const cls of classes) {
    const cToken = normalizeGradeToken(cls.name)
    const cFull = cls.name.trim().toLowerCase()
    const cSec = (cls.section || '').trim().toLowerCase()
    let score = 0
    if (cFull === rawClassName.trim().toLowerCase()) score += 10
    else if (cToken && cToken === targetName) score += 8
    else if (cFull.includes(targetName) || targetName.includes(cToken)) score += 4

    if (score > 0 && targetSection && cSec === targetSection) score += 3
    if (score > bestScore) {
      bestScore = score
      bestId = cls.id
    }
  }
  return bestScore > 0 ? bestId : ''
}

function cleanStr(v: unknown, max = 160): string {
  const raw = typeof v === 'string'
    ? v
    : typeof v === 'number'
      ? String(v)
      : ''
  return stripBlankPlaceholders(raw).slice(0, max)
}

export function cleanPhoneNumber(v: unknown): string {
  const raw = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : ''
  if (!raw) return ''
  // Normalize common scan character mistakes in phone digits (only when string is mostly numeric)
  const candidate = raw
    .replace(/([0-9])[Oo]([0-9])/g, '$10$2')
    .replace(/\D/g, '')
  if (!candidate) return ''
  if (candidate.length === 12 && candidate.startsWith('91') && /^[6-9]/.test(candidate.slice(2))) {
    return candidate.slice(2)
  }
  if (candidate.length === 11 && candidate.startsWith('0') && /^[6-9]/.test(candidate.slice(1))) {
    return candidate.slice(1)
  }
  if (candidate.length >= 7 && candidate.length <= 15) {
    return candidate
  }
  return ''
}

export function cleanEmailAddress(v: unknown): string {
  const raw = typeof v === 'string' ? v : ''
  if (!raw) return ''
  const cleaned = raw
    .trim()
    .replace(/\s*@\s*/g, '@')
    .replace(/,([a-z]{2,4})$/i, '.$1')
    .replace(/\.{2,}/g, '.')
    .replace(/^[<("'`]+|[>)"'`.,;:]+$/g, '')
    .toLowerCase()
  return EMAIL_RE.test(cleaned) && cleaned.length <= 160 ? cleaned : ''
}

function cleanDate(v: unknown): string {
  let s = cleanStr(v, 45)
  if (!s) return ''
  // Fix O->0 and l/I->1 inside date digits
  s = s.replace(/\b([0-9OlI]{1,4})([/.\-\s]+)([0-9OlI]{1,2}|[A-Za-z]+)([/.\-\s]+)([0-9OlI]{2,4})\b/g, (_m, a, sep1, b, sep2, c) => {
    const fixNum = (t: string) => /^[A-Za-z]{3,}$/.test(t) ? t : t.replace(/[Oo]/g, '0').replace(/[lI]/g, '1')
    return `${fixNum(a)}${sep1}${fixNum(b)}${sep2}${fixNum(c)}`
  })
  const iso = /\b(\d{4})[/.\-\s]+(\d{1,2})[/.\-\s]+(\d{1,2})\b/.exec(s)
  if (iso) {
    const year = Number(iso[1])
    const month = Number(iso[2])
    const day = Number(iso[3])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1980 && year <= 2100) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  const dmy = /\b(\d{1,2})[/.\-\s]+(\d{1,2})[/.\-\s]+(\d{2,4})\b/.exec(s)
  if (dmy) {
    let day = Number(dmy[1])
    let month = Number(dmy[2])
    let year = Number(dmy[3])
    if (year < 100) year += year >= 50 ? 1900 : 2000
    if (month > 12 && day <= 12) {
      const tmp = day
      day = month
      month = tmp
    }
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1980 && year <= 2100) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  const dMonY = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})\b/.exec(s)
  if (dMonY) {
    const day = Number(dMonY[1])
    const month = MONTH_MAP[dMonY[2].toLowerCase()]
    const year = Number(dMonY[3])
    if (month && day >= 1 && day <= 31 && year >= 1980 && year <= 2100) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  const monDY = /\b([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/.exec(s)
  if (monDY) {
    const month = MONTH_MAP[monDY[1].toLowerCase()]
    const day = Number(monDY[2])
    const year = Number(monDY[3])
    if (month && day >= 1 && day <= 31 && year >= 1980 && year <= 2100) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  return ''
}

function cleanGender(v: unknown): 'male' | 'female' | 'other' | '' {
  const raw = typeof v === 'string' ? v.trim() : ''
  if (!raw) return ''
  // Checkbox-style: "[x] Male [ ] Female" or "Female ✓"
  if (/(\[x\]|\(x\)|✓|✔)\s*female|female\s*(✓|✔|\[x\]|\(x\))/i.test(raw)) return 'female'
  if (/(\[x\]|\(x\)|✓|✔)\s*male|male\s*(✓|✔|\[x\]|\(x\))/i.test(raw)) return 'male'
  const s = cleanStr(raw, 30).toLowerCase()
  if (/\b(female|girl)\b|^f$/.test(s) && !/\bmale\b/.test(s)) return 'female'
  if (/\b(male|boy)\b|^m$/.test(s)) return 'male'
  if (/\bother\b/.test(s)) return 'other'
  return ''
}

function cleanBloodGroup(v: unknown): string {
  const s = typeof v === 'string' ? v.trim().slice(0, 40) : ''
  const m = /\b(AB|A|B|O|0)\s*(?:\+ve|-ve|positive|negative|\+|-)(?=$|[\s,.;)/])/i.exec(s)
  if (!m) return ''
  const abo = m[1] === '0' ? 'O' : m[1].toUpperCase()
  const signRaw = m[0].slice(m[1].length).trim().toLowerCase()
  const sign = signRaw.startsWith('-') || signRaw.includes('neg') ? '-' : '+'
  return `${abo}${sign}`
}

function splitClassAndSection(raw: string): { className: string; section: string } {
  const s = cleanStr(raw, 80)
    .replace(/\b1x\b/gi, 'IX')
    .replace(/\blx\b/gi, 'IX')
    .replace(/\bx1\b/gi, 'XI')
  if (!s) return { className: '', section: '' }
  const m = /^(?:class|grade|std\.?|standard)?\s*(nursery|l\.?k\.?g\.?|u\.?k\.?g\.?|kg|1[0-2]|[1-9](?:st|nd|rd|th)?|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)(?:\s*[-/(),]\s*(?:sec(?:tion)?\s*)?([A-Za-z]{1,2})|\s*sec(?:tion)?\s*([A-Za-z]{1,2})|\s+([A-Za-z]{1,2})(?=\s*(?:$|[,;|/.])))?\b/i.exec(s)
  if (m) {
    return {
      className: cleanStr(m[1], 40),
      section: cleanStr(m[2] || m[3] || m[4] || '', 10).toUpperCase(),
    }
  }
  return { className: s, section: '' }
}

const KNOWN_INLINE_LABELS = [
  "student(?:'s)?\\s*full\\s*name",
  "student(?:'s)?\\s*name",
  'stud\\.?\\s*name',
  'name\\s+of\\s+(?:the\\s+)?(?:student|pupil|child|candidate)',
  'candidate\\s*name',
  'pupil\\s*name',
  'full\\s*name',
  "father(?:'s|s)?\\s*name",
  "guardian(?:'s|s)?\\s*name",
  "mother(?:'s|s)?\\s*name",
  'admission\\s*(?:no\\.?|number|id)',
  'adm\\.?\\s*(?:no\\.?|number)?',
  'enroll(?:ment)?\\s*(?:no\\.?|number)',
  'reg(?:istration)?\\s*(?:no\\.?|number)',
  'scholar\\s*(?:no\\.?|number)',
  'gr\\.?\\s*(?:no\\.?|number)',
  'roll\\s*(?:no\\.?|number)',
  'r\\.?\\s*no\\.?',
  'class\\s*(?:&|\\/|and)?\\s*sec(?:tion)?',
  'class\\s*applied\\s*for',
  'admitted\\s*(?:in|to)\\s*class',
  'standard',
  'std\\.?',
  'grade',
  'class',
  'section',
  'sec\\.?',
  'gender',
  'sex',
  'blood\\s*(?:group|grp|type)',
  'b\\.?\\s*g\\.?',
  'date\\s*of\\s*birth',
  'd\\.?\\s*o\\.?\\s*b\\.?',
  'dob',
  'birth\\s*date',
  'date\\s*of\\s*(?:joining|admission)',
  'admission\\s*date',
  'joining\\s*date',
  'd\\.?\\s*o\\.?\\s*j\\.?',
  'doj',
  "(?:father|mother|parent|guardian)(?:'s)?\\s*(?:mob(?:ile)?|phone|contact)",
  'mob(?:ile)?\\s*(?:no\\.?|number)?',
  'phone\\s*(?:no\\.?|number)?',
  'ph\\.?\\s*(?:no\\.?|number)?',
  'contact\\s*(?:no\\.?|number)?',
  'whatsapp\\s*(?:no\\.?|number)?',
  'tel(?:ephone)?\\s*(?:no\\.?)?',
  'e-?mail\\s*(?:id|address)?',
  '(?:residential|permanent|present|home)\\s*address',
  'address',
  'addr\\.?',
  'transport\\s*(?:route|van|bus)?',
  'van\\s*(?:no\\.?|route|assigned)?',
  'bus\\s*(?:no\\.?|route)?',
  'conveyance',
]

const INLINE_SPLIT_REGEX = new RegExp(
  `(?:\\t+|\\s{2,})(?=(?:${KNOWN_INLINE_LABELS.join('|')})\\s*(?:[:=\\-]|\\t))`,
  'gi',
)

const ANY_LABEL_LINE_REGEX = new RegExp(
  `^(?:${KNOWN_INLINE_LABELS.join('|')}|school\\s*name|parent\\s*signature|principal\\s*signature|signature)\\s*(?:[:=\\-]|\\t|$)`,
  'i',
)

const NON_NAME_HEADER_RE = /\b(school|academy|college|public|international|convent|vidyalaya|high|secondary|senior|identity|card|id\s*card|admission|form|session|certificate|principal|director|office|bihar|patna|india)\b/i

export function parseOcrTextToStudent(params: {
  ocrText: string
  availableClasses: AvailableClassOption[]
  defaultClassId?: string
}): ExtractedStudentDetails {
  // Labels often appear mid-row when OCR merges columns; split before them even with a single space,
  // but never split combined labels such as "Class & Section" or "Class and Section".
  const ANY_INLINE_LABEL_SPLIT = new RegExp(
    `(?<![&/]|\\band)\\s+(?=(?:${KNOWN_INLINE_LABELS.join('|')})\\s*[:=])`,
    'gi',
  )

  const cleanOcrLine = (line: string) =>
    line
      .normalize('NFKC')
      .replace(/[\u2022\u00b7\u25cf\u25cb\u25aa\u25ab\u25a0\u25a1\u2610\u2611\u2713\u2714\u2717\u2718\u2b50\u2192\u21d2\u25b6\u25c0]/g, ' ')
      .replace(/[|~`^<>_{}\\[\]]+/g, ' ')
      .replace(/^\s*\d{1,2}\s*[.)\]:]\s+/, '')
      .replace(/\s+/g, ' ')
      .trim()

  const rawNormalized = params.ocrText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .flatMap((line) => line.replace(INLINE_SPLIT_REGEX, '\n').split('\n'))
    .flatMap((line) => line.replace(ANY_INLINE_LABEL_SPLIT, '\n').split('\n'))
    .map((line) => cleanOcrLine(line.replace(/\t+/g, ': ')))
    .filter(Boolean)

  const fields: Record<string, string> = {}
  const matchers: Array<{ key: string; re: RegExp }> = [
    { key: 'ignoreSchool', re: /^(?:school|institution|academy|principal|teacher|class)\s*name\b/i },
    { key: 'fatherName', re: /^(?:father(?:'s|s)?\s*(?:name)?|guardian(?:'s|s)?\s*(?:name)?|f\/name|s\/o|d\/o|c\/o)\b(?!\s*(?:mob|phone|contact|occ))/i },
    { key: 'motherName', re: /^(?:mother(?:'s|s)?\s*(?:name)?|m\/name)\b(?!\s*(?:mob|phone|contact|occ))/i },
    { key: 'name', re: /^(?:student(?:'s)?\s*(?:full\s*)?name|stud\.?\s*name|name\s+of\s+(?:the\s+)?(?:student|pupil|child|candidate)|pupil(?:'s)?\s*name|candidate(?:'s)?\s*name|child(?:'s)?\s*name|full\s*name|name)\b/i },
    { key: 'adm', re: /^(?:admission\s*(?:no\.?|number|id)|adm\.?\s*(?:no\.?|number)?|enroll(?:ment)?\s*(?:no\.?|number)|reg(?:istration)?\s*(?:no\.?|number)|scholar\s*(?:no\.?|number)|gr\.?\s*(?:no\.?|number)|sr\.?\s*no\.?|student\s*id)\b/i },
    { key: 'rollNo', re: /^(?:roll\s*(?:no\.?|number)?|r\.?\s*no\.?)\b/i },
    { key: 'classRaw', re: /^(?:class\s*(?:&|\/|and)?\s*sec(?:tion)?|class\s*applied\s*for|admitted\s*(?:in|to)\s*class|standard|std\.?|grade|class)\b/i },
    { key: 'sectionRaw', re: /^(?:section|sec\.?)\b/i },
    { key: 'gender', re: /^(?:gender|sex)\b/i },
    { key: 'bloodGroup', re: /^(?:blood\s*(?:group|grp|type)|b\.?\s*g\.?)\b/i },
    { key: 'dob', re: /^(?:date\s*of\s*birth|d\.?\s*o\.?\s*b\.?|dob|birth\s*date)\b/i },
    { key: 'doj', re: /^(?:date\s*of\s*(?:joining|admission)|admission\s*date|joining\s*date|d\.?\s*o\.?\s*j\.?|doj)\b/i },
    { key: 'phone', re: /^(?:(?:father|mother|parent|guardian)(?:'s)?\s*(?:mob(?:ile)?|phone|contact)|mob(?:ile)?\s*(?:no\.?|number)?|phone\s*(?:no\.?|number)?|ph\.?\s*(?:no\.?|number)?|contact\s*(?:no\.?|number)?|whatsapp\s*(?:no\.?|number)?|tel(?:ephone)?\s*(?:no\.?)?)\b/i },
    { key: 'email', re: /^(?:e-?mail\s*(?:id|address)?|mail\s*(?:id|address)?)\b/i },
    { key: 'address', re: /^(?:(?:residential|permanent|present|home)\s*address|address|addr\.?)\b/i },
    { key: 'vanAssigned', re: /^(?:transport\s*(?:route|van|bus)?|van\s*(?:no\.?|route|assigned)?|bus\s*(?:no\.?|route)?|conveyance)\b/i },
  ]

  for (let i = 0; i < rawNormalized.length; i++) {
    const line = rawNormalized[i]
    for (const { key, re } of matchers) {
      const m = re.exec(line)
      if (!m) continue
      if (key === 'ignoreSchool') break
      let val = stripBlankPlaceholders(line.slice(m[0].length))
      if (!val && i + 1 < rawNormalized.length && !ANY_LABEL_LINE_REGEX.test(rawNormalized[i + 1])) {
        val = stripBlankPlaceholders(rawNormalized[i + 1])
      }
      if (key === 'address' && val) {
        let extraCount = 0
        while (
          extraCount < 2 &&
          i + 1 < rawNormalized.length &&
          !ANY_LABEL_LINE_REGEX.test(rawNormalized[i + 1]) &&
          !/^\+?\d{10,13}$/.test(rawNormalized[i + 1].replace(/[\s-]/g, '')) &&
          !EMAIL_RE.test(rawNormalized[i + 1].trim())
        ) {
          i++
          extraCount++
          const nextPart = stripBlankPlaceholders(rawNormalized[i])
          if (nextPart) val += `, ${nextPart}`
        }
      }
      if (val && !fields[key]) {
        fields[key] = val
      }
      break
    }
  }

  // Handle "Student Name S/O Father Name" or "D/O" inline patterns.
  // Split S/O on the raw OCR value first — cleanTextOnly would strip the slash and lose the marker.
  const rawNameField = fields.name || ''
  let fatherName = cleanTextOnly(cutAtNextField(fields.fatherName || ''), 140)
  let name = ''
  const fullText = rawNormalized.join('\n')

  if (rawNameField && /\b(?:s\/o|d\/o|c\/o|w\/o)\b/i.test(rawNameField)) {
    const parts = rawNameField.split(/\b(?:s\/o|d\/o|c\/o|w\/o)\b/i)
    name = cleanTextOnly(cutAtNextField(parts[0]), 140)
    if (!fatherName && parts[1]) fatherName = cleanTextOnly(cutAtNextField(parts[1]), 140)
  } else {
    name = cleanTextOnly(cutAtNextField(rawNameField), 140)
  }

  if (!name) {
    const soMatch = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\s+(?:s\/o|d\/o)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})\b/.exec(fullText)
    if (soMatch && !NON_NAME_HEADER_RE.test(soMatch[1])) {
      name = cleanTextOnly(soMatch[1], 140)
      if (!fatherName) fatherName = cleanTextOnly(soMatch[2], 140)
    }
  }

  if (!fatherName) {
    const guardianMatch = /\b(?:s\/o|d\/o|w\/o)\s+([\p{L}][\p{L} \t.]{1,50})/iu.exec(fullText)
    if (guardianMatch) fatherName = cleanTextOnly(cutAtNextField(guardianMatch[1]), 140)
  }

  if (!fatherName) {
    const fatherMatch = /\bfather(?:'s|s)?\s*(?:name)?\s*[:=\-]?\s+([\p{L}][\p{L} \t.]{1,50})/iu.exec(fullText)
    if (fatherMatch) fatherName = cleanTextOnly(cutAtNextField(fatherMatch[1]), 140)
  }

  // ID-card fallback: standalone 2-4 word person name line right above Father/Class/Roll/DOB
  if (!name) {
    for (let i = 0; i < rawNormalized.length; i++) {
      const candidate = stripBlankPlaceholders(rawNormalized[i])
      if (
        !ANY_LABEL_LINE_REGEX.test(candidate) &&
        !NON_NAME_HEADER_RE.test(candidate) &&
        !/\d|@/.test(candidate) &&
        /^[A-Za-z]{2,}(?:\s+[A-Za-z]{2,}){1,3}$/.test(candidate) &&
        i + 1 < rawNormalized.length &&
        /^(?:father|mother|class|std|grade|roll|adm|d\.?o\.?b|s\/o|d\/o)/i.test(rawNormalized[i + 1])
      ) {
        name = cleanTextOnly(candidate, 140)
        break
      }
    }
  }

  let extractedClassName = ''
  let extractedSection = cleanMixedText(fields.sectionRaw, 12).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)

  if (fields.classRaw) {
    const classRawValue = trimClassValue(fields.classRaw)
    const parsedCls = splitClassAndSection(classRawValue)
    extractedClassName = cleanMixedText(parsedCls.className, 40)
    if (!extractedSection && parsedCls.section) extractedSection = cleanMixedText(parsedCls.section, 10).toUpperCase()
  }

  if (!extractedClassName) {
    const fallbackCls = /\b(?:class|std\.?|standard|grade)\s*[:\-]?\s*(nursery|l\.?k\.?g\.?|u\.?k\.?g\.?|kg|1[0-2]|[1-9](?:st|nd|rd|th)?|xii|xi|x|1x|lx|ix|viii|vii|vi|v|iv|iii|ii|i)(?:[\s\-/(),]+([A-Za-z]))?\b/i.exec(fullText)
    if (fallbackCls) {
      extractedClassName = cleanMixedText(fallbackCls[1], 40).replace(/^1x$/i, 'IX').replace(/^lx$/i, 'IX')
      if (!extractedSection && fallbackCls[2]) extractedSection = cleanMixedText(fallbackCls[2], 10).toUpperCase()
    }
  }

  if (!extractedSection) {
    const sectionFallback = /\bsection\s*[:\-]?\s*([A-Za-z]{1,2})\b/i.exec(fullText)
    if (sectionFallback) extractedSection = cleanMixedText(sectionFallback[1], 10).toUpperCase()
  }

  const validIds = new Set(params.availableClasses.map((c) => c.id))
  let matchedClassId = extractedClassName
    ? matchSchoolClass(extractedClassName, extractedSection, params.availableClasses)
    : ''
  if (!matchedClassId && params.defaultClassId && validIds.has(params.defaultClassId)) {
    matchedClassId = params.defaultClassId
  }

  // Phone: strictly digits only
  let phone = cleanPhoneNumber(fields.phone)
  if (!phone) {
    const phoneMatch = /(?:\+?91[\s.-]*)?0?([6-9](?:[\s.-]*\d){9})\b/.exec(fullText)
    if (phoneMatch) phone = cleanPhoneNumber(phoneMatch[1])
  }

  // Email: strictly valid email only
  let email = cleanEmailAddress(fields.email)
  if (!email) {
    const normalizedForEmail = fullText.replace(/\s*@\s*/g, '@')
    const emailMatches = [...normalizedForEmail.matchAll(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)]
      .map((m) => cleanEmailAddress(m[0]))
      .filter(Boolean)
    const studentLikely = emailMatches.find((e) => !/^(?:office|info|admin|principal|contact|support|school)@/i.test(e))
    email = studentLikely || emailMatches[0] || ''
  }

  const bloodGroup = cleanBloodGroup(fields.bloodGroup) || cleanBloodGroup(fullText)
  const genderLabelValue = /\b(?:gender|sex)\s*[:=\-]\s*([A-Za-z]+)/i.exec(fullText)?.[1] || ''
  const genderLine = /\b(?:gender|sex)\b[^\n]*/i.exec(fullText)?.[0] || ''
  const genderTicked = /(?:\[x\]|\(x\)|✓|✔)/i.test(genderLine) ? cleanGender(genderLine) : ''
  const gender = cleanGender(fields.gender) || cleanGender(genderLabelValue) || genderTicked
  const dobLabelMatch = /\b(?:d\.?\s*o\.?\s*b\.?|date\s*of\s*birth|birth\s*date)\s*[:=\-]?\s*([0-9A-Za-z][0-9A-Za-z/.\- ]{5,20})/i.exec(fullText)
  const dob = cleanDate(fields.dob) || cleanDate(dobLabelMatch?.[1] || '')
  const doj = cleanDate(fields.doj)
  const admFallback = /\b(?:admission\s*(?:no\.?|number|id)|adm\.?\s*(?:no\.?|number)|adm\s*[:=#-]|admission\s*[:=#-])\s*[:=#-]?\s*([A-Za-z0-9][A-Za-z0-9/_-]{0,30})/i.exec(fullText)
  const adm = (cleanStr(fields.adm, 60) || admFallback?.[1] || '').replace(/[^a-zA-Z0-9/_-]/g, '')
  const rollFallback = /\broll\b\s*(?:no\.?|number)?\s*[:=\-#]?\s*([A-Za-z0-9][A-Za-z0-9-]{0,20})/i.exec(fullText)
  const rollNo = (cleanStr(fields.rollNo, 40) || rollFallback?.[1] || '').replace(/[^a-zA-Z0-9-]/g, '')
  const motherFallback = /\b(?:mother(?:'s|s)?\s*name|mother|m\/name)\s*[:=\-]?\s+([\p{L}][\p{L} \t.]{1,50})/iu.exec(fullText)
  const motherName = cleanTextOnly(cutAtNextField(fields.motherName || ''), 140) || cleanTextOnly(cutAtNextField(motherFallback?.[1] || ''), 140)
  const addressFallback = /\b(?:(?:residential|permanent|present|home)\s+)?address\s*[:=\-]?\s+([^\n]{3,200})/i.exec(fullText)
  const address = cleanAddressText(cutAtNextField(fields.address || '') || cutAtNextField(addressFallback?.[1] || ''), 320)
  const vanAssigned = cleanMixedText(cutAtNextField(fields.vanAssigned || ''), 140)

  const populatedCount = [
    name, extractedClassName, adm, rollNo, fatherName, motherName,
    gender, bloodGroup, dob, doj, phone, email, address, vanAssigned,
  ].filter(Boolean).length

  const confidenceNote = !rawNormalized.length
    ? 'No readable text found in photo — verify or fill Student Name and Class below.'
    : populatedCount > 0
      ? `Extracted ${populatedCount} field${populatedCount === 1 ? '' : 's'} from photo — review and edit details before submitting.`
      : 'Photo scanned, but no labeled fields matched — verify or fill details below.'

  return {
    name,
    matchedClassId,
    extractedClassName,
    extractedSection,
    adm,
    rollNo,
    fatherName,
    motherName,
    gender,
    bloodGroup,
    dob,
    doj,
    phone,
    email,
    address,
    vanAssigned,
    confidenceNote,
    rawText: params.ocrText.trim().slice(0, 1200),
  }
}

interface OverlayWord {
  WordText?: string
  Left?: number
  Top?: number
  Height?: number
  Width?: number
}

interface OverlayLine {
  LineText?: string
  MinTop?: number
  MaxHeight?: number
  Words?: OverlayWord[]
}

function rebuildVisualRowsFromOverlay(lines: OverlayLine[]): string {
  const validLines = lines.filter((l) => (l.Words?.length || 0) > 0 || (l.LineText || '').trim())
  if (!validLines.length) return ''

  const allWords: Array<{ text: string; left: number; top: number; height: number; width: number }> = []
  for (const line of validLines) {
    if (Array.isArray(line.Words) && line.Words.length) {
      for (const w of line.Words) {
        const text = (w.WordText || '').trim()
        if (!text) continue
        allWords.push({
          text,
          left: Number(w.Left) || 0,
          top: Number(w.Top ?? line.MinTop) || 0,
          height: Number(w.Height ?? line.MaxHeight) || 18,
          width: Number(w.Width) || text.length * 8,
        })
      }
    } else if (line.LineText?.trim()) {
      allWords.push({
        text: line.LineText.trim(),
        left: 0,
        top: Number(line.MinTop) || 0,
        height: Number(line.MaxHeight) || 18,
        width: 100,
      })
    }
  }
  if (!allWords.length) return ''

  allWords.sort((a, b) => a.top - b.top || a.left - b.left)

  const rows: Array<{ avgTop: number; avgH: number; words: typeof allWords }> = []
  for (const w of allWords) {
    let placed = false
    for (const row of rows) {
      const tol = Math.max(8, Math.min(row.avgH, w.height) * 0.62)
      if (Math.abs(w.top - row.avgTop) <= tol) {
        row.words.push(w)
        const n = row.words.length
        row.avgTop = (row.avgTop * (n - 1) + w.top) / n
        row.avgH = (row.avgH * (n - 1) + w.height) / n
        placed = true
        break
      }
    }
    if (!placed) {
      rows.push({ avgTop: w.top, avgH: w.height, words: [w] })
    }
  }

  return rows
    .sort((a, b) => a.avgTop - b.avgTop)
    .map((row) => {
      row.words.sort((a, b) => a.left - b.left)
      let out = ''
      let prevRight = -1
      for (const w of row.words) {
        if (out) {
          const gap = w.left - prevRight
          const wideGap = gap > Math.max(20, row.avgH * 1.45)
          out += wideGap ? '\t' : ' '
        }
        out += w.text
        prevRight = Math.max(prevRight, w.left + w.width)
      }
      return out.trim()
    })
    .filter(Boolean)
    .join('\n')
}

async function callOcrSpace(params: {
  apiKey: string
  imageBase64: string
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp'
  engine: '1' | '2'
}): Promise<string> {
  const form = new FormData()
  form.append('base64Image', `data:${params.mimeType};base64,${params.imageBase64}`)
  form.append('OCREngine', params.engine)
  form.append('isTable', 'true')
  form.append('isOverlayRequired', 'true')
  form.append('scale', 'true')
  form.append('detectOrientation', 'true')
  form.append('language', 'eng')

  const response = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    headers: { apikey: params.apiKey },
    body: form,
  })

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '')
    if (response.status === 401 || response.status === 403) {
      throw new Error('Photo Scan API key was rejected. Please verify the Photo Scan key in Settings > Secrets.')
    }
    throw new Error(`Photo analysis service returned HTTP ${response.status}${bodyText ? `: ${bodyText.slice(0, 140)}` : ''}`)
  }

  const payload = (await response.json()) as {
    OCRExitCode?: number
    IsErroredOnProcessing?: boolean
    ErrorMessage?: string | string[]
    ParsedResults?: Array<{
      ParsedText?: string
      ErrorMessage?: string
      TextOverlay?: { Lines?: OverlayLine[] }
    }>
  }

  if (payload.IsErroredOnProcessing) {
    const errMsg = Array.isArray(payload.ErrorMessage)
      ? payload.ErrorMessage.join('; ')
      : payload.ErrorMessage || payload.ParsedResults?.[0]?.ErrorMessage || 'Photo scanning failed.'
    if (/invalid.*api|apikey/i.test(errMsg)) {
      throw new Error('Photo Scan API key is invalid. Please verify it in Settings > Secrets.')
    }
    throw new Error(errMsg)
  }

  const segments: string[] = []
  for (const res of payload.ParsedResults || []) {
    const overlayText = res.TextOverlay?.Lines?.length
      ? rebuildVisualRowsFromOverlay(res.TextOverlay.Lines)
      : ''
    const best = overlayText || (res.ParsedText || '').trim()
    if (best) segments.push(best)
  }
  return segments.join('\n').trim()
}

async function extractWithGeminiFallback(params: {
  apiKey: string
  imageBase64: string
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp'
  availableClasses: AvailableClassOption[]
  defaultClassId?: string
}): Promise<ExtractedStudentDetails> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  })

  const classListText = params.availableClasses.length
    ? params.availableClasses
        .map((c) => `- id="${c.id}" | name="${c.name}" | section="${c.section || ''}"`)
        .join('\n')
    : '(No existing school classes listed)'

  const prompt = [
    'Analyze this school admission form, register page, ID card, or handwritten student note carefully.',
    'Extract ALL visible student details into the JSON schema fields: name, class + section, admission number, roll number, fatherName, motherName, gender, bloodGroup, dob, doj, phone, email, address, vanAssigned.',
    '1. "name" and "extractedClassName" are the most important — always extract them when visible.',
    '2. Set "matchedClassId" from:',
    classListText,
    '3. Normalize dates to YYYY-MM-DD and phone to digits only.',
    '4. Fill every field that is readable on the document — do not leave guardian names, date of birth, gender, phone or address empty when they appear.',
    '5. Values must contain plain readable text only. Never include symbols, bullets, tick marks, checkboxes, extra labels, or punctuation-only noise in any value.',
    '6. Return "" for unreadable/absent fields.',
  ].join('\n')

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction:
      'You are an accurate school admissions document extraction assistant. Return only faithful data visible in the provided image.',
    input: [
      { type: 'image', mime_type: params.mimeType, data: params.imageBase64 },
      { type: 'text', text: prompt },
    ],
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          matchedClassId: { type: 'string' },
          extractedClassName: { type: 'string' },
          extractedSection: { type: 'string' },
          adm: { type: 'string' },
          rollNo: { type: 'string' },
          fatherName: { type: 'string' },
          motherName: { type: 'string' },
          gender: { type: 'string' },
          bloodGroup: { type: 'string' },
          dob: { type: 'string' },
          doj: { type: 'string' },
          phone: { type: 'string' },
          email: { type: 'string' },
          address: { type: 'string' },
          vanAssigned: { type: 'string' },
          confidenceNote: { type: 'string' },
        },
        required: ['name', 'extractedClassName', 'matchedClassId'],
      },
    },
  })

  const rawText = interaction.output_text?.trim()
  if (!rawText) throw new Error('Unable to read text from photo.')
  const parsed = JSON.parse(rawText) as Record<string, unknown>

  const extractedClassName = cleanMixedText(parsed.extractedClassName, 80)
  const extractedSection = cleanMixedText(parsed.extractedSection, 30).toUpperCase()
  const aiMatchedId = cleanStr(parsed.matchedClassId, 120)
  const validIds = new Set(params.availableClasses.map((c) => c.id))

  let matchedClassId = validIds.has(aiMatchedId) ? aiMatchedId : ''
  if (!matchedClassId && extractedClassName) {
    matchedClassId = matchSchoolClass(extractedClassName, extractedSection, params.availableClasses)
  }
  if (!matchedClassId && params.defaultClassId && validIds.has(params.defaultClassId)) {
    matchedClassId = params.defaultClassId
  }

  return {
    name: cleanTextOnly(parsed.name, 140),
    matchedClassId,
    extractedClassName,
    extractedSection,
    adm: cleanMixedText(parsed.adm, 60).replace(/\s+/g, ''),
    rollNo: cleanMixedText(parsed.rollNo, 40).replace(/\s+/g, ''),
    fatherName: cleanTextOnly(parsed.fatherName, 140),
    motherName: cleanTextOnly(parsed.motherName, 140),
    gender: cleanGender(parsed.gender),
    bloodGroup: cleanBloodGroup(parsed.bloodGroup),
    dob: cleanDate(parsed.dob),
    doj: cleanDate(parsed.doj),
    phone: cleanPhoneNumber(parsed.phone),
    email: cleanEmailAddress(parsed.email),
    address: cleanAddressText(parsed.address, 320),
    vanAssigned: cleanMixedText(parsed.vanAssigned, 140),
    confidenceNote: cleanStr(parsed.confidenceNote, 240) || 'Review extracted student details below before submitting.',
  }
}

export async function extractStudentFromPhoto(params: {
  imageBase64: string
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp'
  availableClasses: AvailableClassOption[]
  defaultClassId?: string
}): Promise<ExtractedStudentDetails> {
  const ocrKey = (process.env.OCR_SPACE_API_KEY || process.env.OCR_SPACE_KEY)?.trim()
  if (ocrKey) {
    let scannedText = await callOcrSpace({
      apiKey: ocrKey,
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      engine: '2',
    })
    if (!scannedText) {
      scannedText = await callOcrSpace({
        apiKey: ocrKey,
        imageBase64: params.imageBase64,
        mimeType: params.mimeType,
        engine: '1',
      })
    }
    return parseOcrTextToStudent({
      ocrText: scannedText,
      availableClasses: params.availableClasses,
      defaultClassId: params.defaultClassId,
    })
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim()
  if (geminiKey) {
    return extractWithGeminiFallback({
      apiKey: geminiKey,
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      availableClasses: params.availableClasses,
      defaultClassId: params.defaultClassId,
    })
  }

  throw new Error('Photo Scan API key is not configured yet. Please add it in Settings > Secrets to enable Quick Add (P2A).')
}
