import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs/promises'
import { seedEvidenceData } from './emulator'

const adminEmail = process.env.ADMIN_EMAIL ?? process.env.PRIMARY_ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD ?? process.env.PRIMARY_ADMIN_PASSWORD
const evidenceDir = path.join(process.cwd(), 'testing', 'evidence', 'web')

async function signIn(page: Page) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(adminEmail as string)
  await page.getByTestId('login-password').fill(adminPassword as string)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin/)
  await page.getByRole('link', { name: 'Admin accounts', exact: true }).click()
  await expect(page.getByTestId('account-search')).toBeVisible()
}

async function finishSearch(page: Page) {
  await expect(page.getByText('Loading accounts...')).toHaveCount(0)
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  await fs.mkdir(evidenceDir, { recursive: true })
  await seedEvidenceData()
})

test.beforeEach(async () => {
  test.skip(!adminEmail || !adminPassword, 'Provide ADMIN_EMAIL/ADMIN_PASSWORD or PRIMARY_ADMIN_EMAIL/PRIMARY_ADMIN_PASSWORD.')
})

test('IT-WEB-06 search accounts', async ({ page }) => {
  const firebaseErrors: string[] = []
  page.on('console', (message) => {
    if (/firebase|firestore|endAt/i.test(message.text())) firebaseErrors.push(message.text())
  })
  await signIn(page)

  const search = page.getByTestId('account-search')
  await search.fill('test')
  await finishSearch(page)
  await expect(page.getByTestId(`admin-row-${adminEmail}`)).toBeVisible()
  await page.screenshot({ path: path.join(evidenceDir, 'IT-WEB-06_search_test_fixed.png'), fullPage: true })

  const emailQuery = (adminEmail as string).slice((adminEmail as string).indexOf('@'))
  await search.fill(emailQuery)
  await finishSearch(page)
  await expect(page.getByTestId(`admin-row-${adminEmail}`)).toBeVisible()
  await page.screenshot({ path: path.join(evidenceDir, 'IT-WEB-06_search_example_fixed.png'), fullPage: true })

  await search.fill(`no-match-${Date.now()}`)
  await finishSearch(page)
  await expect(page.getByText('No accounts found.', { exact: true })).toBeVisible()
  await page.screenshot({ path: path.join(evidenceDir, 'IT-WEB-06_no_matching_accounts.png'), fullPage: true })

  await search.fill('Test')
  await finishSearch(page)
  await expect(page.getByTestId(`admin-row-${adminEmail}`)).toBeVisible()
  await search.fill('')
  await finishSearch(page)
  await expect(page.getByTestId(`admin-row-${adminEmail}`)).toBeVisible()
  await page.screenshot({ path: path.join(evidenceDir, 'IT-WEB-06_search_cleared.png'), fullPage: true })

  await search.fill('test')
  await search.fill(emailQuery)
  await finishSearch(page)
  await expect(page.getByTestId(`admin-row-${adminEmail}`)).toBeVisible()
  expect(firebaseErrors).toEqual([])
})
