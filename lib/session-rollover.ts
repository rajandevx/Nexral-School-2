type Rec = Record<string, unknown>

const PRE_PRIMARY_NEXT: Record<string, string> = {
  'play group': 'Nursery',
  playgroup: 'Nursery',
  nursery: 'LKG',
  lkg: 'UKG',
  'lower kg': 'UKG',
  ukg: 'Class 1',
  'upper kg': 'Class 1',
  kg: 'Class 1',
  kindergarten: 'Class 1',
}

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

export function incrementClassName(rawName: string): { nextName: string; graduated: boolean } {
  const name = String(rawName || '').trim()
  if (!name) return { nextName: name, graduated: false }

  const lower = name.toLowerCase()
  if (lower in PRE_PRIMARY_NEXT) {
    return { nextName: PRE_PRIMARY_NEXT[lower], graduated: false }
  }

  // Match Arabic numerals e.g. "Class 9", "Grade 10", "Std 5", "9th", "9"
  const numMatch = /^(.*?)(\d{1,2})(st|nd|rd|th)?(\s*.*)$/i.exec(name)
  if (numMatch) {
    const prefix = numMatch[1] ?? ''
    const gradeNum = Number(numMatch[2])
    const suffix = numMatch[4] ?? ''
    if (gradeNum >= 1 && gradeNum < 12) {
      const nextNum = gradeNum + 1
      const ord = numMatch[3]
        ? nextNum === 1
          ? 'st'
          : nextNum === 2
            ? 'nd'
            : nextNum === 3
              ? 'rd'
              : 'th'
        : ''
      return { nextName: `${prefix}${nextNum}${ord}${suffix}`.trim(), graduated: false }
    }
    if (gradeNum >= 12) {
      return { nextName: name, graduated: true }
    }
  }

  // Match Roman numerals e.g. "Class IX"
  const romanMatch = /^(.*\b)(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)(\b.*)$/.exec(name)
  if (romanMatch) {
    const idx = ROMAN_NUMERALS.indexOf(romanMatch[2])
    if (idx >= 0 && idx < ROMAN_NUMERALS.length - 1) {
      return {
        nextName: `${romanMatch[1]}${ROMAN_NUMERALS[idx + 1]}${romanMatch[3]}`.trim(),
        graduated: false,
      }
    }
    if (idx === ROMAN_NUMERALS.length - 1) {
      return { nextName: name, graduated: true }
    }
  }

  return { nextName: name, graduated: false }
}

function isValidYm(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(val.trim())
}

export function shiftYearMonth(ym: string, addMonths: number): string {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + addMonths, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function currentYearMonth(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export interface SessionPromotionEvent {
  classId: string
  fromName: string
  toName: string
  section: string
  fromSession: string
  toSession: string
  promotedAt: string
  preservedPyqCount: number
  preservedNotesCount: number
}

/**
 * Automatically increments any class whose academic session year has completed
 * (current YYYY-MM is strictly past sessionEnd) while preserving all existing
 * PYQs, E-Library books, and class notes under the previous class name.
 * Idempotent: once promoted, sessionEnd advances by +12 months so it will not
 * re-run until the next academic year completes.
 */
export function rolloverCompletedClassSessions(
  schoolData: Rec,
  now = new Date(),
): { changed: boolean; data: Rec; promoted: SessionPromotionEvent[] } {
  const classes = Array.isArray(schoolData.classes) ? (schoolData.classes as Rec[]) : []
  if (!classes.length) return { changed: false, data: schoolData, promoted: [] }

  const nowYm = currentYearMonth(now)
  const nowIso = now.toISOString()

  let changed = false
  const promoted: SessionPromotionEvent[] = []

  const nextClasses = classes.map((c) => ({ ...c }))
  const nextStudents = Array.isArray(schoolData.students)
    ? (schoolData.students as Rec[]).map((s) => ({ ...s }))
    : []
  const rawExtras =
    schoolData.extras && typeof schoolData.extras === 'object' && !Array.isArray(schoolData.extras)
      ? ({ ...(schoolData.extras as Rec) } as Rec)
      : {}
  const nextElibrary = Array.isArray(rawExtras.elibrary)
    ? (rawExtras.elibrary as Rec[]).map((item) => ({ ...item }))
    : []
  const nextClasswork = Array.isArray(rawExtras.classwork)
    ? (rawExtras.classwork as Rec[]).map((item) => ({ ...item }))
    : []
  const nextArchivedNotes = Array.isArray(rawExtras.archivedNotes)
    ? (rawExtras.archivedNotes as Rec[]).map((item) => ({ ...item }))
    : []
  const nextPromotions = Array.isArray(rawExtras.sessionPromotions)
    ? [...(rawExtras.sessionPromotions as Rec[])]
    : []

  for (const cls of nextClasses) {
    if (cls.sessionGraduated === true) continue
    const explicitEnd = isValidYm(cls.sessionEnd) ? cls.sessionEnd.trim() : ''
    const explicitStart = isValidYm(cls.sessionStart) ? cls.sessionStart.trim() : ''
    const effectiveEnd = explicitEnd || (explicitStart ? shiftYearMonth(explicitStart, 11) : '')
    if (!effectiveEnd) continue
    if (nowYm <= effectiveEnd) continue

    // Prevent runaway multi-year loops by capping at 5 years per check
    let guardSteps = 0
    let curEnd = effectiveEnd
    let curStart = explicitStart || shiftYearMonth(curEnd, -11)

    while (nowYm > curEnd && guardSteps < 5) {
      guardSteps++
      const oldName = String(cls.name || '').trim()
      const section = String(cls.section || '').trim()
      const { nextName, graduated } = incrementClassName(oldName)
      const oldSession = `${curStart} to ${curEnd}`
      const newStart = shiftYearMonth(curStart, 12)
      const newEnd = shiftYearMonth(curEnd, 12)
      const newSession = `${newStart} to ${newEnd}`

      // 1. Preserve PYQs and E-Library items under the previous class name (e.g. "Class 9")
      let preservedPyqCount = 0
      for (const book of nextElibrary) {
        const matchesClassId = book.classId && book.classId === cls.id
        const matchesName =
          !book.classId &&
          String(book.className || '').trim().toLowerCase() === oldName.toLowerCase()
        if (matchesClassId || matchesName) {
          if (!book.preservedForClass) {
            book.className = String(book.className || oldName).trim() || oldName
            book.preservedForClass = oldName
            book.preservedSession = oldSession
            if (matchesClassId) {
              book.originalClassId = cls.id
              // Detach from the incremented classId so Class 9 PYQs stay in Class 9
              book.classId = ''
            }
            preservedPyqCount++
          }
        }
      }

      // 2. Preserve existing class notes / syllabus work under the previous class name
      let preservedNotesCount = 0
      const remainingClasswork: Rec[] = []
      for (const cw of nextClasswork) {
        if (cw.classId === cls.id) {
          nextArchivedNotes.unshift({
            ...cw,
            preservedClassName: oldName,
            preservedSection: section,
            preservedSession: oldSession,
            archivedAt: nowIso,
          })
          // Also save any PDF notes into E-Library "Other Authors" archive under the old class number so students & teachers can always access them
          const cwPdfs = Array.isArray(cw.pdfs) ? (cw.pdfs as Rec[]) : []
          const oldClassNumMatch = /\d+/.exec(oldName)
          const oldClassNo = oldClassNumMatch ? Number(oldClassNumMatch[0]) : 0
          for (const pdf of cwPdfs) {
            const pdfUrl = typeof pdf?.url === 'string' ? pdf.url : ''
            if (!pdfUrl) continue
            const alreadySaved = nextElibrary.some((b) => (b.url === pdfUrl || b.fileUrl === pdfUrl) && (b.className === oldName || Number(b.classNo) === oldClassNo))
            if (!alreadySaved) {
              nextElibrary.unshift({
                id: `NOTE-${String(cw.id || '').slice(0, 12)}-${preservedNotesCount + 1}`,
                kind: 'book',
                classNo: oldClassNo || undefined,
                level: oldClassNo ? `OTHER|${oldClassNo}` : 'OTHER',
                className: oldName,
                subject: String(cw.subject || 'Class Notes'),
                title: String(pdf.name || `${oldName} ${cw.subject || ''} Notes (${cw.date || oldSession})`).slice(0, 140),
                author: `${String(cw.teacherName || 'Faculty')} · Saved Notes (${oldSession})`,
                url: pdfUrl,
                files: [{ name: String(pdf.name || 'Class Notes.pdf'), url: pdfUrl }],
                preservedForClass: oldName,
                preservedSession: oldSession,
                createdAt: String(cw.createdAt || nowIso),
              })
            }
          }
          preservedNotesCount++
        } else {
          remainingClasswork.push(cw)
        }
      }
      if (preservedNotesCount > 0) {
        nextClasswork.length = 0
        nextClasswork.push(...remainingClasswork)
      }

      // 3. Increment class grade & advance academic session dates
      if (graduated) {
        cls.sessionGraduated = true
        cls.lastPromotedAt = nowIso
      } else {
        cls.previousClassName = oldName
        cls.name = nextName
        cls.sessionStart = newStart
        cls.sessionEnd = newEnd
        cls.lastPromotedAt = nowIso
      }

      // 4. Update students enrolled in this class so their class label matches
      if (!graduated && nextName && nextName !== oldName) {
        const displayClass = section ? `${nextName}-${section}` : nextName
        for (const st of nextStudents) {
          if (st.classId === cls.id) {
            st.studentClass = displayClass
          }
        }
      }

      const ev: SessionPromotionEvent = {
        classId: String(cls.id || ''),
        fromName: oldName,
        toName: graduated ? `${oldName} (Session Completed)` : nextName,
        section,
        fromSession: oldSession,
        toSession: graduated ? oldSession : newSession,
        promotedAt: nowIso,
        preservedPyqCount,
        preservedNotesCount,
      }
      promoted.push(ev)
      nextPromotions.unshift({ ...ev })
      changed = true

      if (graduated) break
      curStart = newStart
      curEnd = newEnd
    }
  }

  if (!changed) {
    return { changed: false, data: schoolData, promoted: [] }
  }

  // Completed sessions close their class group: old class messages and chat notices are removed.
  const promotedClassIds = new Set(promoted.map((p) => String(p.classId || '')))
  const nextMessages = Array.isArray(rawExtras.messages)
    ? (rawExtras.messages as Rec[]).filter((m) => {
        const isClassMessage = !m || !m.channelType || m.channelType === 'class'
        if (!isClassMessage) return true
        return !promotedClassIds.has(String(m.classId || ''))
      })
    : rawExtras.messages
  const nextNotifications = Array.isArray(rawExtras.notifications)
    ? (rawExtras.notifications as Rec[]).filter(
        (n) => !(n && n.kind === 'chat' && n.channelType === 'class' && promotedClassIds.has(String(n.classId || ''))),
      )
    : rawExtras.notifications

  const updatedExtras: Rec = {
    ...rawExtras,
    elibrary: nextElibrary.slice(0, 800),
    classwork: nextClasswork,
    archivedNotes: nextArchivedNotes.slice(0, 500),
    sessionPromotions: nextPromotions.slice(0, 100),
    messages: nextMessages,
    notifications: nextNotifications,
  }

  return {
    changed: true,
    data: {
      ...schoolData,
      classes: nextClasses,
      students: nextStudents,
      extras: updatedExtras,
    },
    promoted,
  }
}
