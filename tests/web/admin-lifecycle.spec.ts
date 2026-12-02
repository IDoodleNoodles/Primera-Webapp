import { test, expect, type Page } from '@playwright/test'
import { getEmulatorAdminServices, seedEvidenceData } from './emulator'

const adminEmail = process.env.ADMIN_EMAIL ?? process.env.PRIMARY_ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD ?? process.env.PRIMARY_ADMIN_PASSWORD
let createdUid: string | null = null
let createdEmail: string | null = null

test.describe.configure({ mode: 'serial' })

async function signIn(page: Page) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(adminEmail as string)
  await page.getByTestId('login-password').fill(adminPassword as string)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin/)
  await page.getByRole('link', { name: 'Admin accounts', exact: true }).click()
  await expect(page.getByTestId('account-search')).toBeVisible()
}

test.beforeAll(async () => {
  await seedEvidenceData()
})

test.beforeEach(() => {
  test.skip(!adminEmail || !adminPassword, 'Provide disposable emulator admin credentials.')
})

test.afterEach(async () => {
  if (!createdUid && !createdEmail) return
  const { auth, firestore } = getEmulatorAdminServices()
  let uid = createdUid
  if (!uid && createdEmail) {
    try {
      uid = (await auth.getUserByEmail(createdEmail)).uid
    } catch (error) {
      if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'auth/user-not-found') throw error
    }
  }
  if (!uid) {
    createdEmail = null
    return
  }
  const profileRef = firestore.collection('admins').doc(uid)
  const profile = await profileRef.get()
  if (profile.exists) await profileRef.delete()
  try {
    await auth.deleteUser(uid)
  } catch (error) {
    if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'auth/user-not-found') throw error
  }
  createdUid = null
  createdEmail = null
})

test('admin lifecycle updates Firebase Authentication and Firestore together', async ({ page }) => {
  const { auth, firestore } = getEmulatorAdminServices()
  const email = `admin-lifecycle-${Date.now()}@example.test`
  const updatedEmail = `updated-${email}`
  createdEmail = email

  await signIn(page)
  await page.getByRole('button', { name: 'Create admin', exact: true }).click()
  await page.getByLabel('Name', { exact: true }).fill('Lifecycle Admin')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await expect(page.getByLabel('Firebase Auth UID')).toHaveCount(0)
  await page.getByRole('button', { name: 'Create admin', exact: true }).last().click()

  await page.getByTestId('account-search').fill(email)
  await expect(page.getByTestId(`admin-row-${email}`)).toBeVisible()
  const uid = (await auth.getUserByEmail(email)).uid
  createdUid = uid
  await expect(page.getByTestId('admin-success-msg')).toContainText(`UID ${uid}`)
  const profileRef = firestore.collection('admins').doc(uid)
  await expect.poll(async () => {
    const profile = await profileRef.get()
    const authUser = await auth.getUser(uid)
    return profile.exists && profile.get('active') === true && authUser.email === email
  }).toBe(true)

  let row = page.getByTestId(`admin-row-${email}`)
  await row.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Updated Lifecycle Admin')
  await page.getByLabel('Email', { exact: true }).fill(updatedEmail)
  await page.getByRole('button', { name: 'Save changes' }).click()

  await page.getByTestId('account-search').fill(updatedEmail)
  await expect(page.getByTestId(`admin-row-${updatedEmail}`)).toBeVisible()
  await expect.poll(async () => {
    const profile = await profileRef.get()
    const authUser = await auth.getUser(uid)
    return profile.get('name') === 'Updated Lifecycle Admin'
      && profile.get('email') === updatedEmail
      && authUser.displayName === 'Updated Lifecycle Admin'
      && authUser.email === updatedEmail
  }).toBe(true)

  row = page.getByTestId(`admin-row-${updatedEmail}`)
  await row.getByRole('button', { name: 'Disable' }).click()
  await expect(page.getByRole('dialog')).toContainText('prevent the administrator from signing in')
  await page.getByTestId('admin-confirm-btn').click()
  await expect.poll(async () => {
    const profile = await profileRef.get()
    const authUser = await auth.getUser(uid)
    return profile.get('active') === false && authUser.disabled
  }).toBe(true)

  row = page.getByTestId(`admin-row-${updatedEmail}`)
  await row.getByRole('button', { name: 'Enable' }).click()
  await page.getByTestId('admin-confirm-btn').click()
  await expect.poll(async () => {
    const profile = await profileRef.get()
    const authUser = await auth.getUser(uid)
    return profile.get('active') === true && !authUser.disabled
  }).toBe(true)

  row = page.getByTestId(`admin-row-${updatedEmail}`)
  await row.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('dialog')).toContainText('Delete the administrator profile')
  await page.getByTestId('admin-confirm-btn').click()
  await expect(page.getByTestId(`admin-row-${updatedEmail}`)).toHaveCount(0)
  expect((await profileRef.get()).exists).toBe(false)
  await expect(auth.getUser(uid)).rejects.toMatchObject({ code: 'auth/user-not-found' })
})

test('active admins cannot disable or delete their own account', async ({ page }) => {
  const { auth, firestore } = getEmulatorAdminServices()
  const actor = await auth.getUserByEmail(adminEmail as string)
  const profileRef = firestore.collection('admins').doc(actor.uid)
  await signIn(page)
  await page.getByTestId('account-search').fill(adminEmail as string)

  const row = page.getByTestId(`admin-row-${adminEmail}`)
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: 'Disable' }).click()
  await page.getByTestId('admin-confirm-btn').click()
  await expect(page.getByRole('alert')).toContainText('You cannot disable your own administrator account.')
  await page.getByTestId('admin-cancel-btn').click()

  await row.getByRole('button', { name: 'Delete' }).click()
  await page.getByTestId('admin-confirm-btn').click()
  await expect(page.getByRole('alert')).toContainText('You cannot delete your own administrator account.')
  expect((await profileRef.get()).get('active')).toBe(true)
  expect((await auth.getUser(actor.uid)).disabled).toBe(false)
})
