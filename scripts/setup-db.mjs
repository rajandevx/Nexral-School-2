import { randomBytes, randomUUID, scryptSync } from 'node:crypto'
import { MongoClient } from 'mongodb'

const MONGODB_URI = process.env.MONGODB_URI?.trim()
if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set. Set MONGODB_URI in your environment before running setup-db.mjs.')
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

function hashPassword(password) {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`
}

const client = new MongoClient(MONGODB_URI, {
  maxPoolSize: 5,
  serverSelectionTimeoutMS: 5000,
})

try {
  await client.connect()
  const db = client.db(resolveDbName(MONGODB_URI))

  // Create indexes across all 7 EduSphere collections
  await Promise.all([
    db.collection('portal_accounts').createIndexes([
      { key: { _schoolIdKey: 1, _loginIdLower: 1 }, unique: true, name: 'portal_accounts_school_login_uniq' },
      { key: { id: 1 }, unique: true, name: 'portal_accounts_id_uniq' },
      { key: { schoolId: 1, role: 1 }, name: 'portal_accounts_school_role_idx' },
      { key: { role: 1 }, name: 'portal_accounts_role_idx' },
    ]),
    db.collection('portal_auth_sessions').createIndexes([
      { key: { tokenHash: 1 }, unique: true, name: 'portal_auth_sessions_token_uniq' },
      { key: { expiresAt: 1 }, expireAfterSeconds: 0, name: 'portal_auth_sessions_ttl' },
      { key: { accountId: 1 }, name: 'portal_auth_sessions_account_idx' },
    ]),
    db.collection('portal_schools').createIndexes([
      { key: { schoolId: 1 }, unique: true, name: 'portal_schools_id_uniq' },
      { key: { status: 1 }, name: 'portal_schools_status_idx' },
    ]),
    db.collection('portal_school_data').createIndexes([
      { key: { schoolId: 1 }, unique: true, name: 'portal_school_data_school_uniq' },
    ]),
    db.collection('portal_auth_attempts').createIndexes([
      { key: { attemptKey: 1 }, unique: true, name: 'portal_auth_attempts_key_uniq' },
    ]),
    db.collection('portal_assignments').createIndexes([
      { key: { id: 1 }, unique: true, name: 'portal_assignments_id_uniq' },
      { key: { schoolId: 1, classId: 1 }, name: 'portal_assignments_school_class_idx' },
      { key: { schoolId: 1, createdAt: -1 }, name: 'portal_assignments_school_created_idx' },
    ]),
    db.collection('portal_files').createIndexes([
      { key: { id: 1 }, unique: true, name: 'portal_files_id_uniq' },
      { key: { id: 1, schoolId: 1 }, name: 'portal_files_id_school_idx' },
    ]),
    db.collection('portal_media').createIndexes([
      { key: { pathname: 1 }, unique: true, name: 'portal_media_pathname_uniq' },
    ]),
  ])

  const metaCol = db.collection('portal_meta')
  const [bootstrapMeta, acctCount, schoolCount, schoolDataCount] = await Promise.all([
    metaCol.findOne({ _id: 'bootstrap_v1' }),
    db.collection('portal_accounts').countDocuments({}, { limit: 1 }),
    db.collection('portal_schools').countDocuments({}, { limit: 1 }),
    db.collection('portal_school_data').countDocuments({}, { limit: 1 }),
  ])

  if (bootstrapMeta || acctCount > 0 || schoolCount > 0 || schoolDataCount > 0) {
    await metaCol.updateOne(
      { _id: 'bootstrap_v1' },
      { $setOnInsert: { _id: 'bootstrap_v1', initializedAt: new Date(), preservedExisting: true } },
      { upsert: true },
    )
    console.log(`MongoDB database "${db.databaseName}" already has data — indexes verified and existing data preserved without changes.`)
  } else {
    const now = new Date()
    const seedAccounts = [
      {
        id: randomUUID(),
        loginId: 'admin',
        displayName: 'Main Admin',
        role: 'main_admin',
        schoolId: null,
        managerLoginId: null,
        createdByLogin: 'system',
        passwordHash: hashPassword('12345'),
        active: true,
        mustChangePassword: false,
        createdAt: now,
        updatedAt: now,
        _schoolIdKey: '',
        _loginIdLower: 'admin',
      },
      {
        id: randomUUID(),
        loginId: 'sub01',
        displayName: 'Regional Sub Admin',
        role: 'sub_admin',
        schoolId: null,
        managerLoginId: 'admin',
        createdByLogin: 'admin',
        passwordHash: hashPassword('sub01'),
        active: true,
        mustChangePassword: false,
        createdAt: now,
        updatedAt: now,
        _schoolIdKey: '',
        _loginIdLower: 'sub01',
      },
      {
        id: randomUUID(),
        loginId: 'prin2',
        displayName: 'Mrs. Sunita Sharma',
        role: 'principal',
        schoolId: 'bh02',
        managerLoginId: 'admin',
        createdByLogin: 'admin',
        passwordHash: hashPassword('pass2'),
        active: true,
        mustChangePassword: false,
        createdAt: now,
        updatedAt: now,
        _schoolIdKey: 'bh02',
        _loginIdLower: 'prin2',
      },
    ]

    for (const acc of seedAccounts) {
      await db.collection('portal_accounts').updateOne(
        { _schoolIdKey: acc._schoolIdKey, _loginIdLower: acc._loginIdLower },
        { $setOnInsert: acc },
        { upsert: true },
      )
    }

    await db.collection('portal_schools').updateOne(
      { schoolId: 'bh02' },
      {
        $setOnInsert: {
          schoolId: 'bh02',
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

    await metaCol.updateOne(
      { _id: 'bootstrap_v1' },
      { $setOnInsert: { _id: 'bootstrap_v1', initializedAt: now, preservedExisting: false } },
      { upsert: true },
    )

    console.log(`MongoDB database "${db.databaseName}" initialized with indexes and core accounts.`)
  }
} finally {
  await client.close()
}
