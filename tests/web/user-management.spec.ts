import { test, expect, type Page } from '@playwright/test'
import { evidencePatient, getEmulatorAdminServices, seedEvidenceData } from './emulator'

const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_CURRENT_PASSWORD
const primaryEmail = process.env.PRIMARY_ADMIN_EMAIL ?? process.env.ADMIN_EMAIL
const primaryPassword = process.env.PRIMARY_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD
let createdUid: string | null = null

test.describe.configure({ mode: 'serial' })

async function signInAsAdmin(page: Page) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(adminEmail as string)
  await page.getByTestId('login-password').fill(adminPassword as string)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin\/users/)
  await expect(page.getByTestId('user-account-search')).toBeVisible()
}

async function signInAsSuperadmin(page: Page) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(primaryEmail as string)
  await page.getByTestId('login-password').fill(primaryPassword as string)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin/)
  await expect(page.getByRole('link', { name: 'Pending user deletions' })).toBeVisible()
}

test.beforeAll(async () => {
  await seedEvidenceData()
})

test.beforeEach(() => {
  test.skip(!adminEmail || !adminPassword || !primaryEmail, 'Provide disposable emulator superadmin and admin credentials.')
})

test.afterEach(async () => {
  if (!adminEmail || !primaryEmail) return
  const { auth, firestore } = getEmulatorAdminServices()
  const patient = evidencePatient()
  try {
    const user = await auth.getUserByEmail(patient.email)
    await auth.updateUser(user.uid, { disabled: false })
    await firestore.collection('accountSummaries').doc(user.uid).update({
      name: 'Evidence Patient',
      username: 'evidence-patient',
      status: 'active',
    })
    await firestore.collection('accountDeletionRequests').doc(`user_${user.uid}`).delete()
  } catch (error) {
    if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'auth/user-not-found') throw error
  }
  if (!createdUid) return
  await firestore.recursiveDelete(firestore.doc(`users/${createdUid}`))
  await firestore.doc(`accountSummaries/${createdUid}`).delete()
  for (const collectionName of ['checkins', 'goals', 'activity_logs', 'transcriptions', 'alerts', 'doctorLinkRequests', 'assignments', 'reports']) {
    const snapshot = await firestore.collection(collectionName).where('userId', '==', createdUid).get()
    const patientSnapshot = await firestore.collection(collectionName).where('patientId', '==', createdUid).get()
    const batch = firestore.batch()
    snapshot.docs.forEach((document) => batch.delete(document.ref))
    patientSnapshot.docs.forEach((document) => batch.delete(document.ref))
    await batch.commit()
  }
  await firestore.doc(`doctors/test-user-deletion/assignedPatients/${createdUid}`).delete()
  await firestore.doc(`doctors/test-user-deletion`).delete()
  await firestore.collection('accountDeletionRequests').doc(`user_${createdUid}`).delete()
  try { await auth.deleteUser(createdUid) }
  catch (error) {
    if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'auth/user-not-found') throw error
  }
  createdUid = null
})

test('admins manage summary-only user accounts and can cancel a deletion request', async ({ page }) => {
  const { auth, firestore } = getEmulatorAdminServices()
  const patient = evidencePatient()
  const patientAuth = await auth.getUserByEmail(patient.email)
  const summaryRef = firestore.collection('accountSummaries').doc(patientAuth.uid)

  await signInAsAdmin(page)
  await page.goto('/admin/accounts')
  await expect(page).toHaveURL(/\/admin\/users/)
  await page.getByTestId('user-account-search').fill(patient.email)
  const row = page.getByTestId(`user-row-${patient.email}`)
  await expect(row).toBeVisible()

  const columns = await page.getByRole('columnheader').allTextContents()
  expect(columns).toEqual(['Name', 'Username', 'Email', 'Status', 'Created', 'Last active', 'Actions'])
  await expect(page.getByText('patient and clinical records are not accessible here')).toBeVisible()

  await row.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Updated Evidence Patient')
  await page.getByLabel('Username', { exact: true }).fill('updated-evidence')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(row).toContainText('Updated Evidence Patient')
  const editedSummary = await summaryRef.get()
  expect(editedSummary.get('name')).toBe('Updated Evidence Patient')
  expect(editedSummary.get('username')).toBe('updated-evidence')

  await row.getByRole('button', { name: 'Schedule deletion' }).click()
  await page.getByTestId('user-confirm-btn').click()
  await expect(row).toContainText('deletion pending')
  expect((await summaryRef.get()).get('status')).toBe('disabled')
  expect((await auth.getUser(patientAuth.uid)).disabled).toBe(true)
  const deletion = await firestore.collection('accountDeletionRequests').doc(`user_${patientAuth.uid}`).get()
  expect(deletion.exists).toBe(true)
  expect(deletion.get('deleteAfter').toDate().getTime() - deletion.get('requestedAt').toDate().getTime()).toBeGreaterThanOrEqual(10 * 24 * 60 * 60 * 1000 - 1000)

  await row.getByRole('button', { name: 'Cancel deletion' }).click()
  await page.getByTestId('user-confirm-btn').click()
  await expect(row).not.toContainText('deletion pending')
  expect((await summaryRef.get()).get('status')).toBe('active')
  expect((await auth.getUser(patientAuth.uid)).disabled).toBe(false)
})

test('superadmins can finalize eligible user deletions and remove associated data', async ({ page }) => {
  const { auth, firestore } = getEmulatorAdminServices()
  const email = `user-deletion-${Date.now()}@example.test`
  const authUser = await auth.createUser({ email, password: 'Disposable!123', displayName: 'Deletion Test User' })
  createdUid = authUser.uid
  await firestore.collection('accountSummaries').doc(authUser.uid).set({
    name: 'Deletion Test User',
    username: 'deletion-test-user',
    email,
    status: 'active',
    createdAt: new Date(),
    lastActive: new Date(),
    nameLower: 'deletion test user',
    emailLower: email,
  })
  await firestore.doc(`users/${authUser.uid}`).set({ role: 'patient', clinicalNote: 'private-health-note' })
  await firestore.doc(`users/${authUser.uid}/smartwatchHealthRecords/record-1`).set({ heartRate: 100 })
  await firestore.doc(`users/${authUser.uid}/pregnancy_history/history-1`).set({ note: 'private-pregnancy-note' })
  await firestore.collection('checkins').doc(`test-${authUser.uid}`).set({ userId: authUser.uid })
  await firestore.collection('goals').doc(`test-${authUser.uid}`).set({ userId: authUser.uid })
  await firestore.collection('activity_logs').doc(`test-${authUser.uid}`).set({ userId: authUser.uid })
  await firestore.collection('transcriptions').doc(`test-${authUser.uid}`).set({ userId: authUser.uid })
  await firestore.collection('alerts').doc(`test-${authUser.uid}`).set({ patientId: authUser.uid })
  await firestore.collection('doctorLinkRequests').doc(`test-${authUser.uid}`).set({ patientId: authUser.uid })
  await firestore.collection('assignments').doc(`patient-${authUser.uid}`).set({ patientId: authUser.uid })
  await firestore.collection('assignments').doc(`user-${authUser.uid}`).set({ userId: authUser.uid })
  await firestore.collection('reports').doc(`patient-${authUser.uid}`).set({ patientId: authUser.uid })
  await firestore.collection('reports').doc(`user-${authUser.uid}`).set({ userId: authUser.uid })
  await firestore.doc('doctors/test-user-deletion').set({ name: 'Test Doctor' })
  await firestore.doc(`doctors/test-user-deletion/assignedPatients/${authUser.uid}`).set({ patientId: authUser.uid })

  await signInAsAdmin(page)
  await page.getByTestId('user-account-search').fill(email)
  const userRow = page.getByTestId(`user-row-${email}`)
  await expect(userRow).toBeVisible()
  await userRow.getByRole('button', { name: 'Schedule deletion' }).click()
  await page.getByTestId('user-confirm-btn').click()
  const requestRef = firestore.collection('accountDeletionRequests').doc(`user_${authUser.uid}`)
  await expect.poll(async () => (await requestRef.get()).exists).toBe(true)
  await requestRef.update({ deleteAfter: new Date(Date.now() - 1000) })

  await page.getByTestId('logout-btn').click()
  await expect(page.getByTestId('login-submit')).toBeVisible()
  await signInAsSuperadmin(page)
  await page.getByRole('link', { name: 'Pending user deletions' }).click()
  const requestRow = page.getByTestId(`deletion-row-${authUser.uid}`)
  await expect(requestRow).toBeVisible()
  await expect(page.getByText('private-health-note')).toHaveCount(0)
  await requestRow.getByRole('button', { name: 'Finalize deletion' }).click()
  await page.getByRole('button', { name: 'Confirm permanent deletion' }).click()

  await expect(requestRow).toHaveCount(0)
  await expect(auth.getUser(authUser.uid)).rejects.toMatchObject({ code: 'auth/user-not-found' })
  expect((await firestore.doc(`accountSummaries/${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.doc(`users/${authUser.uid}/smartwatchHealthRecords/record-1`).get()).exists).toBe(false)
  expect((await firestore.doc(`users/${authUser.uid}/pregnancy_history/history-1`).get()).exists).toBe(false)
  expect((await firestore.collection('checkins').doc(`test-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('goals').doc(`test-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('activity_logs').doc(`test-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('transcriptions').doc(`test-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('alerts').doc(`test-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('doctorLinkRequests').doc(`test-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('assignments').doc(`patient-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('assignments').doc(`user-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('reports').doc(`patient-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.collection('reports').doc(`user-${authUser.uid}`).get()).exists).toBe(false)
  expect((await firestore.doc(`doctors/test-user-deletion/assignedPatients/${authUser.uid}`).get()).exists).toBe(false)
  createdUid = null
})
