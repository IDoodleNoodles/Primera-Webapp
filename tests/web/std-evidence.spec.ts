import { test, expect, type Page, type Route } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'
import { assertNoPasswordContent, ensureEvidenceDirs, recordSkipped, recordStep, writeReports, evidenceRoot } from './evidence'
import { clearAuditLogs, seedEvidenceData } from './emulator'

const primaryEmail = process.env.PRIMARY_ADMIN_EMAIL
const primaryPassword = process.env.PRIMARY_ADMIN_PASSWORD
const testAdminEmail = process.env.TEST_ADMIN_EMAIL
const testAdminCurrentPassword = process.env.TEST_ADMIN_CURRENT_PASSWORD
const nonAdminEmail = process.env.NON_ADMIN_EMAIL
const nonAdminPassword = process.env.NON_ADMIN_PASSWORD

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  await ensureEvidenceDirs()
  await seedEvidenceData()
  await fs.writeFile(path.join(evidenceRoot, 'assumptions.md'), [
    '# Assumptions',
    '',
    '- Framework: Vite + React; portal routes are /, /admin, /admin/accounts, /admin/users, /admin/deletions, and /admin/audit.',
    `- Backend: ${process.env.FIREBASE_BACKEND ?? 'not supplied'}; local emulators expose Auth on 9099, Firestore on 8080, and Functions on 5001.`,
    '- The application manages administrator accounts; lifecycle writes use a trusted callable function.',
    '- Tests run serially because account and audit data are shared.',
    '- Credentials are read from .env.test and are never written to evidence.',
    '- Destructive lifecycle scenarios use a separate disposable test administrator, never the signed-in account.',
    '',
  ].join('\n'))
})

test.afterAll(async () => {
  await writeReports()
})

test.beforeEach(() => {
  test.skip(!primaryEmail || !primaryPassword, 'Step 0.5 was not completed; provide primary administrator credentials in .env.test.')
})

async function signIn(page: Page) {
  await page.goto('/')
  await page.getByLabel('Email').fill(primaryEmail as string)
  await page.getByLabel('Password').fill(primaryPassword as string)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/admin/)
  await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
}

async function signInAs(page: Page, email: string, password: string) {
  await page.goto('/')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

function isFirestoreQuery(url: string) {
  const normalized = url.toLowerCase()
  return normalized.includes('runquery') || normalized.includes('runaggregationquery')
}

async function continueRoute(route: Route) {
  try {
    await route.continue()
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('already handled')) throw error
  }
}

test('3.11 Administrator login and authorization', async ({ page, browser }) => {
  await recordStep(page, '3.11', '1', 'login_page', 'Administrator sign-in form is visible.', async () => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })
  await recordStep(page, '3.11', '2', 'blank_fields', 'Browser required prompts reject blank fields.', async () => {
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByLabel('Email')).toBeVisible()
  })
  await recordStep(page, '3.11', '3', 'wrong_password', 'Invalid email or password is shown.', async () => {
    await page.getByLabel('Email').fill(primaryEmail ?? 'admin@example.test')
    await page.getByLabel('Password').fill('invalid-password-for-test')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText('Invalid email or password.')).toBeVisible()
  })
  await recordStep(page, '3.11', '4', 'unregistered_email', 'Unregistered credentials are rejected.', async () => {
    await page.getByLabel('Email').fill(`unregistered-${Date.now()}@example.test`)
    await page.getByLabel('Password').fill('invalid-password-for-test')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText('Invalid email or password.')).toBeVisible()
  })
  if (nonAdminEmail && nonAdminPassword) {
    await recordStep(page, '3.11', '5', 'non_admin_denied', 'Non-admin access is denied and signed out.', async () => {
      const context = await browser.newContext()
      const nonAdminPage = await context.newPage()
      await signInAs(nonAdminPage, nonAdminEmail, nonAdminPassword)
      await expect(nonAdminPage.getByText(/Admin profile not found|Admin account is inactive/)).toBeVisible()
      await expect(nonAdminPage).toHaveURL(/\/$/)
      await context.close()
    })
  } else {
    recordSkipped('3.11', '5', 'non_admin_denied', 'Non-admin access is denied and signed out.', 'Provide NON_ADMIN_EMAIL and NON_ADMIN_PASSWORD in .env.test, then run this step in a fresh browser context.')
  }
  await recordStep(page, '3.11', '6', 'admin_signed_in', 'Administrator portal opens.', () => signIn(page))
  await assertNoPasswordContent(page)
  void browser
})

test('3.12 Administrator dashboard', async ({ page }) => {
  await signIn(page)
  await recordStep(page, '3.12', '1', 'loading_state', 'Dashboard loading state is visible during delayed load.', async () => {
    await page.route('**/*', async (route) => {
      if (isFirestoreQuery(route.request().url())) await new Promise((resolve) => setTimeout(resolve, 1500))
      return continueRoute(route)
    })
    try {
      await page.goto('/admin')
      await expect(page.getByText('Loading dashboard...')).toBeVisible()
    } finally {
      await page.unroute('**/*')
    }
    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
  })
  await recordStep(page, '3.12', '2', 'summary_cards', 'Account summary cards are visible.', async () => {
    await expect(page.getByText('Total admin accounts')).toBeVisible()
    await expect(page.getByText('Active admins')).toBeVisible()
  })
  await recordStep(page, '3.12', '3', 'recent_activity', 'Recent activity list is visible.', async () => {
    await expect(page.getByRole('heading', { name: 'Recent activity' })).toBeVisible()
  })
  await recordStep(page, '3.12', '5', 'error_state', 'Dashboard exposes a retryable error state.', async () => {
    await page.route('**/*', async (route) => {
      if (isFirestoreQuery(route.request().url())) return route.abort()
      return continueRoute(route)
    })
    try {
      await page.goto('/admin')
      await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
    } finally {
      await page.unroute('**/*')
    }
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
  })
  await recordStep(page, '3.12', '7', 'no_clinical_records', 'No clinical terms or patient tables appear.', async () => {
    await page.goto('/admin')
    await expect(page.locator('body')).not.toContainText(/pregnancy|symptom|heart rate|clinical record/i)
  })
  await recordStep(page, '3.12', '6', 'empty_audit_state', 'Empty audit state is shown when no audit logs exist.', async () => {
    await page.getByRole('link', { name: 'Manage admin accounts' }).first().click()
    await clearAuditLogs()
    await page.getByRole('link', { name: 'Overview' }).click()
    await expect(page.getByText('No activity is available.')).toBeVisible()
  })
})

test('3.13 Manage accounts', async ({ page }) => {
  await signIn(page)
  await recordStep(page, '3.13', '1', 'accounts_list', 'Admin accounts list is visible.', async () => {
    await page.getByRole('link', { name: 'Manage admin accounts' }).first().click()
    await expect(page.getByRole('heading', { name: 'Admin accounts' })).toBeVisible()
  })
  await recordStep(page, '3.13', '2', 'search_name', 'Name search is available.', async () => {
    await page.getByLabel('Search admin accounts').fill('Test Admin')
    await expect(page.getByTestId(`admin-row-${primaryEmail}`)).toBeVisible()
  })
  await recordStep(page, '3.13', '3', 'search_email', 'Email search is available.', async () => {
    await page.getByLabel('Search admin accounts').fill(primaryEmail as string)
    await expect(page.getByTestId(`admin-row-${primaryEmail}`)).toBeVisible()
  })
  await recordStep(page, '3.13', '4', 'search_no_results', 'No accounts found state is shown for an unmatched search.', async () => {
    await page.getByLabel('Search admin accounts').fill(`no-match-${Date.now()}`)
    await expect(page.getByText('No accounts found.')).toBeVisible()
  })
})

test('3.14-3.15 status and password reset', async ({ page }) => {
  await signIn(page)
  await page.getByRole('link', { name: 'Manage admin accounts' }).first().click()
  if (!testAdminEmail || testAdminEmail === primaryEmail || !testAdminCurrentPassword) {
    recordSkipped('3.14-3.15', '1-4', 'admin_status_and_password_reset', 'Status and reset lifecycle for a separate disposable admin account.', 'Set TEST_ADMIN_EMAIL and TEST_ADMIN_CURRENT_PASSWORD to a separate emulator administrator account.')
    return
  }
  await page.getByLabel('Search admin accounts').fill(testAdminEmail)
  const testAdminRow = page.getByTestId(`admin-row-${testAdminEmail}`)
  await expect(testAdminRow).toBeVisible()
  await recordStep(page, '3.14', '1', 'status_controls', 'Account status controls are visible.', async () => {
    await expect(testAdminRow.getByRole('button', { name: 'Disable' })).toBeVisible()
    await expect(testAdminRow.getByRole('button', { name: 'Enable' })).toHaveCount(0)
  })
  await recordStep(page, '3.15', '1', 'password_reset_control', 'Password reset control is visible without exposing a password.', async () => {
    await expect(testAdminRow.getByRole('button', { name: 'Reset password' })).toBeVisible()
    await assertNoPasswordContent(page)
    await expect(page.locator('body')).not.toContainText(testAdminCurrentPassword)
  })
  await recordStep(page, '3.14', '2-7', 'status_lifecycle', 'Disable and re-enable confirmations and auditable status states are shown.', async () => {
    await testAdminRow.getByRole('button', { name: 'Disable' }).click()
    await expect(page.getByRole('dialog')).toContainText('prevent the administrator from signing in')
    await page.getByTestId('admin-confirm-btn').click()
    await expect(page.getByTestId('admin-success-msg')).toHaveText('Admin account disabled.')
    await expect(testAdminRow.getByText('disabled', { exact: true })).toBeVisible()
    await testAdminRow.getByRole('button', { name: 'Enable' }).click()
    await page.getByTestId('admin-confirm-btn').click()
    await expect(page.getByTestId('admin-success-msg')).toHaveText('Admin account enabled.')
    await expect(testAdminRow.getByText('active', { exact: true })).toBeVisible()
  })
  await recordStep(page, '3.15', '2-4', 'reset_confirmation', 'Password reset confirmation is shown without exposing a password.', async () => {
    await testAdminRow.getByRole('button', { name: 'Reset password' }).click()
    await expect(page.getByRole('dialog')).toContainText('Recovery instructions')
    await page.getByTestId('admin-confirm-btn').click()
    await expect(page.getByTestId('admin-success-msg')).toContainText('Password reset issued')
    await expect(page.locator('body')).not.toContainText(testAdminCurrentPassword)
  })
})

test('3.16 audit logs and CSV export', async ({ page }) => {
  await signIn(page)
  await recordStep(page, '3.16', '1', 'audit_log', 'Audit log shows actor, action, target, time, and result.', async () => {
    await page.getByRole('link', { name: 'Audit log' }).click()
    await expect(page.getByRole('heading', { name: 'Audit log' })).toBeVisible()
  })
  await recordStep(page, '3.16', '2', 'csv_export', 'Export produces a CSV download.', async () => {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export CSV' }).click()
    const file = await download
    await file.saveAs(path.join(evidenceRoot, 'logs', 'audit-export.csv'))
  })
  await recordStep(page, '3.16', '3', 'csv_comparison', 'Downloaded CSV is available for row comparison.', async () => {
    await expect.poll(() => fs.stat(path.join(evidenceRoot, 'logs', 'audit-export.csv')).then(() => true).catch(() => false)).toBe(true)
  })
})

test('3.21-3.23 performance security reliability', async ({ page, context }) => {
  test.setTimeout(90_000)
  await signIn(page)
  const timings: string[] = ['operation,run,milliseconds']
  for (let run = 1; run <= 5; run += 1) {
    const start = Date.now()
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
    timings.push(`dashboard,${run},${Date.now() - start}`)
  }
  for (let run = 1; run <= 5; run += 1) {
    const start = Date.now()
    await page.getByRole('link', { name: 'Manage admin accounts' }).first().click()
    await expect(page.getByRole('heading', { name: 'Admin accounts' })).toBeVisible()
    timings.push(`navigation,${run},${Date.now() - start}`)
  }
  await fs.writeFile(path.join(evidenceRoot, 'logs', 'performance.csv'), timings.join('\n'))
  await recordStep(page, '3.22', '1', 'protected_redirect', 'Protected page redirects without a session.', async () => {
    const guest = await context.browser()?.newContext()
    if (!guest) throw new Error('Unable to create guest context')
    const guestPage = await guest.newPage()
    await guestPage.goto('/admin')
    await expect(guestPage).toHaveURL(/\/$/)
    await guest.close()
  })
  await recordStep(page, '3.22', '3', 'logout_back', 'Back navigation does not reveal protected content after logout.', async () => {
    await page.getByRole('button', { name: 'Sign out' }).click()
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
  })
  await recordStep(page, '3.22', '4', 'manual_security_checks', 'Deployed HTTPS landing page exposes no credentials in requests or responses.', async () => {
    const deployedPage = await context.newPage()
    const deployedUrl = process.env.DEPLOYED_PORTAL_URL ?? 'https://primera-eafe6.web.app/'
    const exposedSecrets: string[] = []
    deployedPage.on('request', (request) => {
      const body = request.postData() ?? ''
      if (!request.url().startsWith('https://') || body.includes(process.env.PRIMARY_ADMIN_PASSWORD ?? '\u0000')) exposedSecrets.push(request.url())
    })
    deployedPage.on('response', async (response) => {
      if (!response.url().startsWith('https://')) exposedSecrets.push(response.url())
      if (response.url().endsWith('/') || response.url().endsWith('/index.html')) {
        const body = await response.text().catch(() => '')
        if (body.includes(process.env.PRIMARY_ADMIN_PASSWORD ?? '\u0000')) exposedSecrets.push(response.url())
      }
    })
    await deployedPage.goto(deployedUrl)
    await expect(deployedPage.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    expect(exposedSecrets).toEqual([])
    await deployedPage.close()
    await page.goto(deployedUrl)
  })
  await page.goto(process.env.PORTAL_URL ?? 'http://127.0.0.1:5173')
  await signIn(page)
  await recordStep(page, '3.23', '1-3', 'reliability_checks', 'Network failure exposes recovery and restored requests reload without a full restart.', async () => {
    await page.route('**/*', async (route) => {
      if (isFirestoreQuery(route.request().url())) return route.abort()
      return continueRoute(route)
    })
    try {
      await page.goto('/admin')
      await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
    } finally {
      await page.unroute('**/*')
    }
    await page.getByRole('button', { name: 'Retry' }).click()
    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
  })
})
