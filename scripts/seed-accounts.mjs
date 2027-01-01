import { randomBytes, randomUUID, scryptSync } from 'node:crypto'
import { MongoClient } from 'mongodb'

const MONGODB_URI = process.env.MONGODB_URI?.trim()
if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set. Set MONGODB_URI in your environment before running seed-accounts.mjs.')
  process.exit(1)
}

function resolveDbName(uri) {
  const explicit = process.env.MONGODB_DB_NAME?.trim()
  if (explicit) return explicit
  try {
    const parsed = new URL(uri)
    const pathname = parsed.pathname.replace(/^\/+/, '').trim()
    if (pathname) return decodeURIComponent(pathname)
  } catch {
    // Use default database name
  }
  return 'edusphere'
}

const SCHOOL_ID = 'bih01'
const SCHOOL_NAME = 'Bihar International School'
const BH02_ID = 'bh02'

function hashPassword(password) {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`
}

function dateStr(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function grade(pct) {
  if (pct >= 90) return 'A+'
  if (pct >= 80) return 'A'
  if (pct >= 70) return 'B+'
  if (pct >= 60) return 'B'
  if (pct >= 50) return 'C'
  return 'D'
}

function seedAttendance(codes, rates) {
  const today = new Date()
  const att = {}
  codes.forEach((code, sIdx) => {
    att[code] = {}
    const rate = rates[sIdx] ?? 0.85
    for (let mOffset = -1; mOffset <= 0; mOffset++) {
      const ref = new Date(today.getFullYear(), today.getMonth() + mOffset, 1)
      const maxDay = mOffset === 0 ? today.getDate() : new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate()
      for (let d = 1; d <= maxDay; d++) {
        const obj = new Date(ref.getFullYear(), ref.getMonth(), d)
        const dow = obj.getDay()
        if (dow === 0) continue
        if ((d + sIdx) % 2 === 0 || dow === (sIdx % 5) + 1) {
          const key = `${obj.getFullYear()}-${String(obj.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          const hash = ((d * 11 + sIdx * 17 + (mOffset + 2) * 5) % 100) / 100
          att[code][key] = hash < rate ? 'present' : 'absent'
        }
      }
    }
  })
  return att
}

function seedExams(subjects, offset) {
  const make = (max, base) => subjects.map((s, idx) => {
    const obtained = Math.min(max, Math.max(1, Math.round(max * (base + (idx % 3) * 0.03 + offset * 0.02))))
    return { code: s.code, name: s.name, max, obtained, grade: grade((obtained / max) * 100) }
  })
  return [
    { id: 'EX-MT1', type: 'Mid-Term Collection', title: 'Mid-Term Exam - I', date: '18 Sep 2026', sgpa: (8.4 + offset * 0.2).toFixed(2), subjects: make(50, 0.8) },
    { id: 'EX-MT2', type: 'Mid-Term Collection', title: 'Mid-Term Exam - II', date: '24 Oct 2026', sgpa: (8.6 + offset * 0.2).toFixed(2), subjects: make(50, 0.84) },
    { id: 'EX-MTH-NOV', type: 'Monthly Test', title: 'Monthly Test - November', date: '25 Nov 2026', sgpa: (8.8 + offset * 0.2).toFixed(2), subjects: make(25, 0.86) },
    { id: 'EX-FINAL', type: 'Term Finals', title: 'Comprehensive Term Examination', date: '28 Nov 2026', sgpa: (8.7 + offset * 0.2).toFixed(2), subjects: make(100, 0.83) },
  ]
}

const subjectsFor = (suffix, faculty, room) => [
  { id: `SUB-${suffix}-1`, code: `MTH${suffix}`, name: 'Mathematics', faculty: faculty[0], room },
  { id: `SUB-${suffix}-2`, code: `SCI${suffix}`, name: 'General Science', faculty: faculty[1], room },
  { id: `SUB-${suffix}-3`, code: `ENG${suffix}`, name: 'English', faculty: faculty[2], room },
  { id: `SUB-${suffix}-4`, code: `HIS${suffix}`, name: 'History', faculty: faculty[3], room },
  { id: `SUB-${suffix}-5`, code: `HIN${suffix}`, name: 'Hindi', faculty: faculty[4], room },
]

const classes = [
  {
    id: 'CLS-BIH-9A', schoolId: SCHOOL_ID, name: 'Class 9', section: 'A', room: 'Room 201',
    classIncharge: 'Anita Kumari', totalFee: 36000, installmentsCount: 3,
    subjects: subjectsFor('09', ['Anita Kumari', 'Ramesh Prasad', 'Sunita Verma', 'Manoj Singh', 'Pooja Sharma'], 'Room 201'),
  },
  {
    id: 'CLS-BIH-10A', schoolId: SCHOOL_ID, name: 'Class 10', section: 'A', room: 'Room 305',
    classIncharge: 'Ramesh Prasad', totalFee: 42000, installmentsCount: 3,
    subjects: subjectsFor('10', ['Ramesh Prasad', 'Anita Kumari', 'Sunita Verma', 'Manoj Singh', 'Pooja Sharma'], 'Room 305'),
  },
]

const teacherAccounts = [
  { id: 't101', name: 'Anita Kumari', subject: 'Mathematics', classId: 'CLS-BIH-9A' },
  { id: 't102', name: 'Ramesh Prasad', subject: 'General Science', classId: 'CLS-BIH-10A' },
]

const studentAccounts = [
  { adm: '1001', name: 'Aarav Kumar', classId: 'CLS-BIH-9A', rate: 0.92, paid: 24000 },
  { adm: '1002', name: 'Ananya Singh', classId: 'CLS-BIH-9A', rate: 0.88, paid: 36000 },
  { adm: '1003', name: 'Rohan Mishra', classId: 'CLS-BIH-9A', rate: 0.81, paid: 12000 },
  { adm: '1004', name: 'Priya Jha', classId: 'CLS-BIH-10A', rate: 0.9, paid: 28000 },
  { adm: '1005', name: 'Vikram Yadav', classId: 'CLS-BIH-10A', rate: 0.85, paid: 14000 },
]

const teachers = teacherAccounts.map((t) => ({
  id: t.id,
  schoolId: SCHOOL_ID,
  name: t.name,
  designation: 'Subject Faculty',
  subject: t.subject,
  assignedClassId: t.classId,
  email: `${t.id}@biharinternational.edu.in`,
  phone: '+91 98760 11223',
  joinedAt: '2024-04-01',
  selfAttendance: {},
}))

const inr = (n) => `INR ${n.toLocaleString('en-IN')}.00`

const students = studentAccounts.map((s) => {
  const cls = classes.find((c) => c.id === s.classId)
  const initials = s.name.split(' ').map((p) => p[0]).join('').toUpperCase().slice(0, 2)
  const codes = cls.subjects.map((x) => x.code)
  return {
    adm: s.adm,
    schoolId: SCHOOL_ID,
    classId: cls.id,
    name: s.name,
    studentClass: cls.name,
    doj: '2024-04-01',
    initials,
    photoUrl: `https://placehold.co/160x160/79A854/ffffff?text=${encodeURIComponent(initials)}`,
    email: `${s.adm}@student.biharinternational.edu.in`,
    phone: '+91 98000 00000',
    dueAmount: inr(Math.max(cls.totalFee - s.paid, 0)),
    lastFeeSync: s.paid >= cls.totalFee ? 'Fully paid' : 'Installment received',
    subjectAttendance: seedAttendance(codes, codes.map((_, i) => s.rate - (i % 3) * 0.02)),
    exams: seedExams(cls.subjects, Number(s.adm) % 3),
    receipts: s.paid > 0
      ? [{ id: `RCP-${s.adm}-01`, title: 'Tuition Fee Installment', date: '2026-07-05', amount: inr(Math.min(s.paid, 12000)) }]
      : [],
  }
})

const notices = [
  {
    id: 'NOT-BIH-001', schoolId: SCHOOL_ID, targetAudience: 'ALL', category: 'Event',
    title: 'Annual Sports Day', body: 'The annual sports day will be held on the school ground. Students should report in sports uniform by 8:00 AM.',
    author: 'Principal', date: dateStr(-2), unread: true, photoUrl: '',
  },
  {
    id: 'NOT-BIH-002', schoolId: SCHOOL_ID, targetAudience: 'ALL', category: 'Holiday',
    title: 'Winter Break Announcement', body: 'The school will remain closed for the winter break. Classes resume as per the academic calendar.',
    author: 'Principal', date: dateStr(-5), unread: true, photoUrl: '',
  },
  {
    id: 'NOT-BIH-003', schoolId: SCHOOL_ID, targetAudience: 'CLS-BIH-9A', category: 'Academic',
    title: 'Class 9-A Parent Meeting', body: 'A parent-teacher meeting for Class 9-A is scheduled this Saturday at 10:00 AM in Room 201.',
    author: 'Anita Kumari (Faculty)', date: dateStr(-1), unread: true, photoUrl: '',
  },
]

const sampleAssignments = [
  { cls: 'CLS-BIH-9A', code: 'MTH09', name: 'Mathematics', title: 'Chapter 5 Exercises', desc: 'Solve all questions from Exercise 5.1 and 5.2 in your notebook.', due: 2, marks: 20, teacher: 't101', teacherName: 'Anita Kumari' },
  { cls: 'CLS-BIH-9A', code: 'SCI09', name: 'General Science', title: 'Lab Report: Motion', desc: 'Write a lab report on the motion experiment performed in class.', due: 3, marks: 25, teacher: 't101', teacherName: 'Anita Kumari' },
  { cls: 'CLS-BIH-9A', code: 'HIS09', name: 'History', title: 'World War I Essay', desc: 'Write a 500-word essay on the causes of World War I.', due: 5, marks: 30, teacher: 't101', teacherName: 'Anita Kumari' },
  { cls: 'CLS-BIH-10A', code: 'SCI10', name: 'General Science', title: 'Chemical Reactions Worksheet', desc: 'Complete the worksheet on types of chemical reactions.', due: 4, marks: 20, teacher: 't102', teacherName: 'Ramesh Prasad' },
]

const adminAccounts = [
  { loginId: 'admin', name: 'Main Admin', role: 'main_admin', password: '12345', manager: null },
  { loginId: 'sub01', name: 'Regional Sub Admin', role: 'sub_admin', password: 'sub01', manager: 'admin' },
]

const schoolAccounts = [
  { loginId: 'prin', name: 'Dr. Suresh Kumar', role: 'principal', password: 'pass1' },
  ...teacherAccounts.map((t) => ({ loginId: t.id, name: t.name, role: 'teacher', password: t.id })),
  ...studentAccounts.map((s) => ({ loginId: s.adm, name: s.name, role: 'student', password: s.adm })),
  { loginId: 'accc', name: 'Meena Devi', role: 'accountant', password: 'acc1' },
  { loginId: 'lib', name: 'Rakesh Pandey', role: 'librarian', password: 'libr' },
]

const bh02Accounts = [
  { loginId: 'prin2', name: 'Mrs. Sunita Sharma', role: 'principal', password: 'pass2' },
]

async function upsertAccount(db, { loginId, name, role, password, schoolId = null, manager = null, createdBy }) {
  const now = new Date()
  const _schoolIdKey = String(schoolId ?? '')
  const _loginIdLower = String(loginId).toLowerCase()
  await db.collection('portal_accounts').updateOne(
    { _schoolIdKey, _loginIdLower },
    {
      $set: {
        loginId,
        displayName: name,
        role,
        schoolId,
        managerLoginId: manager,
        createdByLogin: createdBy,
        passwordHash: hashPassword(password),
        active: true,
        mustChangePassword: false,
        updatedAt: now,
        _schoolIdKey,
        _loginIdLower,
      },
      $setOnInsert: {
        id: randomUUID(),
        createdAt: now,
      },
    },
    { upsert: true },
  )
}

const FORCE_RESET = process.argv.includes('--force-reset')

const client = new MongoClient(MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 15000 })
try {
  await client.connect()
  const db = client.db(resolveDbName(MONGODB_URI))
  const now = new Date()

  const existingAccounts = await db.collection('portal_accounts').countDocuments({}, { limit: 1 })
  const existingSchools = await db.collection('portal_schools').countDocuments({}, { limit: 1 })
  const existingData = await db.collection('portal_school_data').countDocuments({}, { limit: 1 })

  if (!FORCE_RESET && (existingAccounts > 0 || existingSchools > 0 || existingData > 0)) {
    console.log(
      `MongoDB "${db.databaseName}" already contains data. Skipping seed to preserve existing records (pass --force-reset only if you intentionally want to reset demo records).`,
    )
    process.exit(0)
  }

  if (FORCE_RESET) {
    await db.collection('portal_auth_sessions').deleteMany({ schoolId: { $in: ['', SCHOOL_ID, BH02_ID] } })
    await db.collection('portal_auth_attempts').deleteMany({})
    await db.collection('portal_accounts').deleteMany({ role: 'super_admin' })
  }

  for (const a of adminAccounts) {
    await upsertAccount(db, { ...a, createdBy: 'admin' })
  }

  await db.collection('portal_schools').updateOne(
    { schoolId: SCHOOL_ID },
    {
      $setOnInsert: {
        schoolId: SCHOOL_ID,
        schoolName: SCHOOL_NAME,
        address: 'Boring Road, Patna, Bihar 800001',
        phone: '+91 612 234 5678',
        email: 'office@biharinternational.edu.in',
        principalName: 'Dr. Suresh Kumar',
        principalLoginId: 'prin',
        status: 'approved',
        requestedByLogin: 'admin',
        requestedByRole: 'main_admin',
        approvedByLogin: 'admin',
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true },
  )

  await db.collection('portal_schools').updateOne(
    { schoolId: BH02_ID },
    {
      $setOnInsert: {
        schoolId: BH02_ID,
        schoolName: 'BH02 Model Public School',
        address: 'Kankarbagh Main Road, Patna, Bihar 800020',
        phone: '+91 612 235 0202',
        email: 'principal@bh02model.edu.in',
        principalName: 'Mrs. Sunita Sharma',
        principalLoginId: 'prin2',
        status: 'approved',
        requestedByLogin: 'admin',
        requestedByRole: 'main_admin',
        approvedByLogin: 'admin',
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true },
  )

  for (const a of schoolAccounts) {
    await upsertAccount(db, { ...a, schoolId: SCHOOL_ID, createdBy: 'admin' })
  }
  for (const a of bh02Accounts) {
    await upsertAccount(db, { ...a, schoolId: BH02_ID, createdBy: 'admin' })
  }

  await db.collection('portal_school_data').updateOne(
    { schoolId: SCHOOL_ID },
    { $setOnInsert: { schoolId: SCHOOL_ID, data: { classes, teachers, students, notices }, updatedAt: now } },
    { upsert: true },
  )

  const existingAssignments = await db.collection('portal_assignments').countDocuments({ schoolId: SCHOOL_ID }, { limit: 1 })
  if (existingAssignments === 0) {
    await db.collection('portal_assignments').insertMany(
      sampleAssignments.map((a) => ({
        id: randomUUID(),
        schoolId: SCHOOL_ID,
        classId: a.cls,
        subjectCode: a.code,
        subjectName: a.name,
        title: a.title,
        description: a.desc,
        dueDate: dateStr(a.due),
        maxMarks: a.marks,
        attachmentUrl: null,
        teacherLoginId: a.teacher,
        teacherName: a.teacherName,
        createdAt: now,
        updatedAt: now,
      })),
    )
  }

  await db.collection('portal_meta').updateOne(
    { _id: 'bootstrap_v1' },
    { $setOnInsert: { _id: 'bootstrap_v1', initializedAt: now, preservedExisting: false } },
    { upsert: true },
  )

  console.log(`Seeded MongoDB "${db.databaseName}" with admin/sub_admin, schools bih01 & bh02, staff, students, notices and assignments.`)
} finally {
  await client.close()
}
