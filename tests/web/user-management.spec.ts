import { test, expect, type Page } from '@playwright/test'
import { evidencePatient, getEmulatorAdminServices, seedEvidenceData } from './emulator'

const adminEmail = process.env.TEST_ADMIN_EMAIL
const adminPassword = process.env.TEST_ADMIN_CURRENT_PASSWORD

test.describe.configure({ mode: 'serial' })

async function signInAsAdmin(page: Page) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(adminEmail as string)
  await page.getByTestId('login-password').fill(adminPassword as string)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin$/)
  await page.getByRole('link', { name: 'User accounts', exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/users/)
  await expect(page.getByTestId('user-account-search')).toBeVisible()
}

test.beforeAll(async () => {
  await seedEvidenceData()
})

test.beforeEach(() => {
  test.skip(!adminEmail || !adminPassword, 'Provide disposable emulator admin credentials.')
})

test.afterEach(async () => {
  const { auth, firestore } = getEmulatorAdminServices()
  const patient = evidencePatient()
  try {
    const user = await auth.getUserByEmail(patient.email)
    await firestore.collection('accountSummaries').doc(user.uid).update({
      name: 'Evidence Patient',
      username: 'evidence-patient',
      status: 'active',
    })
  } catch (error) {
    if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'auth/user-not-found') throw error
  }
})

test('admins can edit user summaries and send password resets without lifecycle controls', async ({ page }) => {
  const { auth, firestore } = getEmulatorAdminServices()
  const patient = evidencePatient()
  const patientAuth = await auth.getUserByEmail(patient.email)
  const summaryRef = firestore.collection('accountSummaries').doc(patientAuth.uid)

  await signInAsAdmin(page)
  await page.getByTestId('user-account-search').fill(patient.email)
  const row = page.getByTestId(`user-row-${patient.email}`)
  await expect(row).toBeVisible()

  const columns = await page.getByRole('columnheader').allTextContents()
  expect(columns).toEqual(['Name', 'Username', 'Email', 'Status', 'Created', 'Last active', 'Actions'])
  await expect(page.getByText('patient and clinical records are not accessible here')).toBeVisible()
  await expect(row.getByRole('button', { name: 'Disable' })).toHaveCount(0)
  await expect(row.getByRole('button', { name: 'Schedule deletion' })).toHaveCount(0)

  await row.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Updated Evidence Patient')
  await page.getByLabel('Username', { exact: true }).fill('updated-evidence')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(row).toContainText('Updated Evidence Patient')
  const editedSummary = await summaryRef.get()
  expect(editedSummary.get('name')).toBe('Updated Evidence Patient')
  expect(editedSummary.get('username')).toBe('updated-evidence')
  expect(editedSummary.get('nameLower')).toBe('updated evidence patient')

  await row.getByRole('button', { name: 'Reset password' }).click()
  await page.getByTestId('user-confirm-btn').click()
  await expect(page.getByText('Password reset issued. Recovery instructions were sent to the user email.')).toBeVisible()
})
