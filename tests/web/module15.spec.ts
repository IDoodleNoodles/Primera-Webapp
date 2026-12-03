import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'
import { seedEvidenceData } from './emulator'

const screenshotDir = path.join(process.cwd(), 'screenshots', 'module15')
const adminEmail = process.env.ADMIN_EMAIL ?? process.env.PRIMARY_ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD ?? process.env.PRIMARY_ADMIN_PASSWORD
const testAdminEmail = process.env.TEST_ADMIN_EMAIL
const testAdminCurrentPassword = process.env.TEST_ADMIN_CURRENT_PASSWORD
const resetLink = process.env.RESET_LINK
const newPassword = process.env.NEW_PASSWORD

function isLocalResetLink(value: string | undefined) {
  if (!value) return false
  try {
    const url = new URL(value)
    return ['127.0.0.1', 'localhost'].includes(url.hostname) && url.port === '9099'
  } catch {
    return false
  }
}

test.describe.configure({ mode: 'serial' })

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(email)
  await page.getByTestId('login-password').fill(password)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin/)
  await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
}

async function navigateToAccounts(page: Page) {
  await page.getByRole('link', { name: 'Admin accounts', exact: true }).click()
  await expect(page.getByTestId('account-search')).toBeVisible()
}

async function navigateToAudit(page: Page) {
  await page.getByRole('link', { name: 'Audit log' }).click()
  await expect(page.getByTestId('audit-log-list')).toBeVisible()
}

async function screenshot(page: Page, name: string) {
  await fs.mkdir(screenshotDir, { recursive: true })
  await page.screenshot({ path: path.join(screenshotDir, `${name}.png`), fullPage: true })
}

test.beforeAll(async () => {
  await fs.mkdir(screenshotDir, { recursive: true })
  await seedEvidenceData()
})

test.beforeEach(async () => {
  test.skip(!adminEmail || !adminPassword, 'Provide ADMIN_EMAIL/ADMIN_PASSWORD or PRIMARY_ADMIN_EMAIL/PRIMARY_ADMIN_PASSWORD.')
  test.skip(!testAdminEmail || testAdminEmail === adminEmail || !testAdminCurrentPassword, 'Provide credentials for a separate disposable test administrator.')
})

test('01 login and select test admin', async ({ page }) => {
  await signIn(page, adminEmail as string, adminPassword as string)
  await navigateToAccounts(page)
  await page.getByTestId('account-search').fill(testAdminEmail)
  await expect(page.getByTestId(`admin-row-${testAdminEmail}`)).toBeVisible()
})

test('02 cancel reset', async ({ page }) => {
  await signIn(page, adminEmail as string, adminPassword as string)
  await navigateToAccounts(page)
  await page.getByTestId('account-search').fill(testAdminEmail)
  await page.getByTestId('reset-password-btn').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await screenshot(page, 'm15_01_confirmation_dialog')
  await page.getByTestId('admin-cancel-btn').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByTestId('admin-success-msg')).toHaveCount(0)
  await screenshot(page, 'm15_02_after_cancel_no_message')
})

test('03 confirm reset', async ({ page }) => {
  await signIn(page, adminEmail as string, adminPassword as string)
  await navigateToAccounts(page)
  await page.getByTestId('account-search').fill(testAdminEmail)
  await page.getByTestId('reset-password-btn').click()
  await page.getByTestId('admin-confirm-btn').click()
  await expect(page.getByTestId('admin-success-msg')).toContainText('Password reset issued')
  await screenshot(page, 'm15_03_confirmation_message')
})

test('04 no password exposed', async ({ page }) => {
  await signIn(page, adminEmail as string, adminPassword as string)
  await navigateToAccounts(page)
  await page.getByTestId('account-search').fill(testAdminEmail)
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(testAdminCurrentPassword)
  await screenshot(page, 'm15_04_no_password_displayed')
})

test('05 use reset link', async ({ page }) => {
  await signIn(page, adminEmail as string, adminPassword as string)
  await navigateToAccounts(page)
  await screenshot(page, 'm15_05_reset_email')
  test.skip(!isLocalResetLink(resetLink), 'RESET_LINK must point to the local Firebase Auth emulator.')
  test.skip(!newPassword, 'NEW_PASSWORD is required to verify login.')
  await page.goto(resetLink as string)
  await screenshot(page, 'm15_06_firebase_reset_page')

  const passwordField = page.locator('input[type="password"]').first()
  await expect(passwordField).toBeVisible({ timeout: 15_000 })
  await passwordField.fill(newPassword as string)
  const confirmField = page.locator('input[type="password"]').nth(1)
  if (await confirmField.count()) await confirmField.fill(newPassword as string)

  const saveButton = page.getByRole('button', { name: /save|continue|reset/i }).first()
  await saveButton.click()

  test.skip(!newPassword, 'NEW_PASSWORD is required to verify login.')
  await signIn(page, testAdminEmail, newPassword as string)
  await screenshot(page, 'm15_07_login_with_new_password')
})

test('06 verify audit log', async ({ page }) => {
  await signIn(page, adminEmail as string, adminPassword as string)
  await navigateToAudit(page)
  await expect(page.getByText('PASSWORD_RESET_ISSUED', { exact: true }).first()).toBeVisible()
  await expect(page.getByText(testAdminEmail, { exact: false }).first()).toBeVisible()
  await screenshot(page, 'm15_08_audit_log_entry')
})
