import { test, expect, type Page } from '@playwright/test'
import { getEmulatorAdminServices, seedEvidenceData } from './emulator'

const adminEmail = process.env.PRIMARY_ADMIN_EMAIL ?? process.env.ADMIN_EMAIL
const adminPassword = process.env.PRIMARY_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD

test.describe.configure({ mode: 'serial' })

async function signInAs(page: Page, email: string, password: string) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(email)
  await page.getByTestId('login-password').fill(password)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin/)
  await expect(page.getByTestId('logout-btn')).toBeVisible()
}

test.beforeAll(async () => {
  await seedEvidenceData()
})

test.beforeEach(() => {
  test.skip(!adminEmail || !adminPassword, 'Provide disposable emulator admin credentials.')
})

test('superadmins can review admin accounts and issue password resets', async ({ page }) => {
  await signInAs(page, adminEmail as string, adminPassword as string)
  await expect(page.getByText('Total admin accounts')).toBeVisible()
  await page.getByRole('link', { name: 'Admin accounts', exact: true }).click()
  await expect(page.getByTestId('account-search')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Admin accounts' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create admin' })).toHaveCount(0)

  await page.getByTestId('account-search').fill(adminEmail as string)
  const row = page.getByTestId(`admin-row-${adminEmail}`)
  await expect(row).toBeVisible()
  await expect(row.getByRole('button', { name: 'Edit' })).toHaveCount(0)
  await expect(row.getByRole('button', { name: 'Disable' })).toHaveCount(0)
  await expect(row.getByRole('button', { name: 'Schedule deletion' })).toHaveCount(0)

  await row.getByRole('button', { name: 'Reset password' }).click()
  await page.getByTestId('admin-confirm-btn').click()
  await expect(page.getByTestId('admin-success-msg')).toContainText('Password reset issued')

  await page.getByRole('link', { name: 'Audit log' }).click()
  await expect(page.getByRole('heading', { name: 'Audit log' })).toBeVisible()
  await expect(page.getByTestId('audit-log-list')).toBeVisible()
})

test('admins can manage user summaries but do not get superadmin dashboard or audit access', async ({ page }) => {
  const { auth, firestore } = getEmulatorAdminServices()
  const email = `admin-spark-${Date.now()}@example.test`
  const password = 'DisposableAdmin!123'
  const adminUser = await auth.createUser({ email, password, displayName: 'Spark Admin' })

  try {
    await firestore.collection('admins').doc(adminUser.uid).set({
      name: 'Spark Admin',
      email,
      role: 'admin',
      active: true,
      createdAt: new Date(),
      lastActive: new Date(),
    })

    await signInAs(page, email, password)
    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
    await expect(page.getByText('Admin account metrics and audit reports are available to superadmins')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Audit log' })).toHaveCount(0)

    await page.goto('/admin/audit')
    await expect(page).toHaveURL(/\/admin\/users/)
  } finally {
    await firestore.collection('admins').doc(adminUser.uid).delete()
    await auth.deleteUser(adminUser.uid)
  }
})
