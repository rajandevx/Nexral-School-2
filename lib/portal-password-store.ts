import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { portalSchoolData } from '@/lib/db/schema'

type Rec = Record<string, unknown>

/**
 * Records a school user's current login password inside the school's PIN-gated
 * Secure Folder map (`data.extras.secureFolder.userPasswords`), keyed by lowercase loginId.
 * Never exposed in normal GET responses — only accessible to the school Principal
 * after verifying the Secure Folder password.
 */
export async function recordSchoolUserPassword(schoolId: string | null | undefined, loginId: string, password: string) {
  const sid = typeof schoolId === 'string' ? schoolId.trim().toLowerCase() : ''
  const key = loginId.trim().toLowerCase()
  if (!sid || !key || !password) return

  await db.transaction(async (tx) => {
    await tx.insert(portalSchoolData).values({ schoolId: sid, data: {} }).onConflictDoNothing()
    const [row] = await tx
      .select()
      .from(portalSchoolData)
      .where(eq(portalSchoolData.schoolId, sid))
      .for('update')
    const data = (row?.data ?? {}) as Rec
    const extras = data.extras && typeof data.extras === 'object' ? { ...(data.extras as Rec) } : {}
    const secureFolder = extras.secureFolder && typeof extras.secureFolder === 'object'
      ? { ...(extras.secureFolder as Rec) }
      : {}
    const userPasswords = secureFolder.userPasswords && typeof secureFolder.userPasswords === 'object' && !Array.isArray(secureFolder.userPasswords)
      ? { ...(secureFolder.userPasswords as Record<string, string>) }
      : {}
    userPasswords[key] = password
    secureFolder.userPasswords = userPasswords
    extras.secureFolder = secureFolder
    await tx
      .update(portalSchoolData)
      .set({ data: { ...data, extras }, updatedAt: new Date() })
      .where(eq(portalSchoolData.schoolId, sid))
  })
}
