import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth, type UserRecord } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const projectId = 'demo-primera'
const patientEmail = process.env.EVIDENCE_PATIENT_EMAIL ?? 'evidence-patient-record@example.test'
const patientPassword = process.env.EVIDENCE_PATIENT_PASSWORD ?? 'EvidencePatient!123'

function requireEmulators() {
  if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
    throw new Error('Evidence seeding requires the Firestore and Auth emulators.')
  }
  const app = getApps()[0] ?? initializeApp({ projectId })
  return { auth: getAuth(app), firestore: getFirestore(app) }
}

async function ensureUser(email: string, password: string, displayName: string) {
  const { auth } = requireEmulators()
  let user: UserRecord
  try {
    user = await auth.getUserByEmail(email)
  } catch (error) {
    if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'auth/user-not-found') throw error
    user = await auth.createUser({ email, password, displayName })
  }
  return user
}

export async function seedEvidenceData() {
  const primaryEmail = process.env.PRIMARY_ADMIN_EMAIL ?? process.env.ADMIN_EMAIL
  const primaryPassword = process.env.PRIMARY_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD
  const nonAdminEmail = process.env.NON_ADMIN_EMAIL
  const nonAdminPassword = process.env.NON_ADMIN_PASSWORD
  const testAdminEmail = process.env.TEST_ADMIN_EMAIL
  const testAdminPassword = process.env.TEST_ADMIN_CURRENT_PASSWORD
  if (!primaryEmail || !primaryPassword) return

  const { firestore } = requireEmulators()
  const adminUser = await ensureUser(primaryEmail, primaryPassword, process.env.TEST_ADMIN_NAME ?? 'Test Admin')
  const now = new Date()
  await firestore.collection('admins').doc(adminUser.uid).set({
    name: 'Test Admin',
    email: primaryEmail,
    role: 'superadmin',
    active: true,
    createdAt: now,
    lastActive: now,
  })

  if (testAdminEmail && testAdminPassword) {
    const conflictingEmail = [primaryEmail, nonAdminEmail, patientEmail]
      .some((email) => email?.toLowerCase() === testAdminEmail.toLowerCase())
    if (conflictingEmail) {
      throw new Error('TEST_ADMIN_EMAIL must be separate from the primary admin, non-admin, and evidence patient.')
    }
    const testAdmin = await ensureUser(testAdminEmail, testAdminPassword, 'Test Admin')
    await firestore.collection('admins').doc(testAdmin.uid).set({
      name: 'Test Admin',
      email: testAdminEmail,
      role: 'admin',
      active: true,
      createdAt: now,
      lastActive: now,
    })
  }

  if (nonAdminEmail && nonAdminPassword) {
    const nonAdminUser = await ensureUser(nonAdminEmail, nonAdminPassword, 'Non-admin Test User')
    await firestore.collection('admins').doc(nonAdminUser.uid).set({
      name: 'Disabled Admin',
      email: nonAdminEmail,
      role: 'admin',
      active: false,
      createdAt: now,
      lastActive: now,
    })
  }

  const patient = await ensureUser(patientEmail, patientPassword, 'Evidence Patient')
  await firestore.collection('accountSummaries').doc(patient.uid).set({
    name: 'Evidence Patient',
    username: 'evidence-patient',
    email: patientEmail,
    status: 'active',
    createdAt: now,
    lastActive: now,
    nameLower: 'evidence patient',
    emailLower: patientEmail.toLowerCase(),
  })
  await firestore.collection('accountSummaries').doc(`${patient.uid}-test-match`).set({
    name: 'Test Account',
    username: 'test-account',
    email: 'test-account@example.test',
    status: 'active',
    createdAt: now,
    lastActive: now,
    nameLower: 'test account',
    emailLower: 'test-account@example.test',
  })
}

export async function clearAuditLogs() {
  const { firestore } = requireEmulators()
  const snapshots = await firestore.collection('auditLogs').get()
  const batch = firestore.batch()
  snapshots.docs.forEach((snapshot) => batch.delete(snapshot.ref))
  await batch.commit()
}

export function getEmulatorAdminServices() {
  return requireEmulators()
}

export function evidencePatient() {
  return { email: patientEmail, password: patientPassword }
}
