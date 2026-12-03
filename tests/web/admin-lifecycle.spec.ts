import { test, expect, type Page } from '@playwright/test'
import { getEmulatorAdminServices, seedEvidenceData } from './emulator'

const adminEmail = process.env.PRIMARY_ADMIN_EMAIL ?? process.env.ADMIN_EMAIL
const adminPassword = process.env.PRIMARY_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD
let createdUid: string | null = null
let createdEmail: string | null = null

test.describe.configure({ mode: 'serial' })

async function signInAs(page: Page, email: string, password: string) {
  await page.goto('/')
  await page.getByTestId('login-email').fill(email)
  await page.getByTestId('login-password').fill(password)
  await page.getByTestId('login-submit').click()
  await expect(page).toHaveURL(/\/admin/)
  await expect(page.getByTestId('logout-btn')).toBeVisible()
}

async function signIn(page: Page) {
  await signInAs(page, adminEmail as string, adminPassword as string)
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
  await firestore.collection('accountDeletionRequests').doc(`admin_${uid}`).delete()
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
  await row.getByRole('button', { name: 'Schedule deletion' }).click()
  await expect(page.getByRole('dialog')).toContainText('10-day grace period')
  await page.getByTestId('admin-confirm-btn').click()
  await expect(page.getByTestId(`admin-row-${updatedEmail}`)).toContainText('deletion pending')
  expect((await profileRef.get()).get('active')).toBe(false)
  expect((await auth.getUser(uid)).disabled).toBe(true)
  const deletionRef = firestore.collection('accountDeletionRequests').doc(`admin_${uid}`)
  const deletion = await deletionRef.get()
  expect(deletion.exists).toBe(true)
  await expect(page.getByTestId(`admin-row-${updatedEmail}`).getByRole('button', { name: 'Finalize deletion' })).toBeDisabled()

  await deletionRef.update({ deleteAfter: new Date(Date.now() - 1000) })
  await page.reload()
  await expect(page.getByTestId('account-search')).toBeVisible()
  await page.getByTestId('account-search').fill(updatedEmail)
  row = page.getByTestId(`admin-row-${updatedEmail}`)
  await expect(row.getByRole('button', { name: 'Finalize deletion' })).toBeEnabled()
  await row.getByRole('button', { name: 'Finalize deletion' }).click()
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

  await row.getByRole('button', { name: 'Schedule deletion' }).click()
  await page.getByTestId('admin-confirm-btn').click()
  await expect(page.getByRole('alert')).toContainText('You cannot request deletion of your own account.')
  expect((await profileRef.get()).get('active')).toBe(true)
  expect((await auth.getUser(actor.uid)).disabled).toBe(false)
})

test('admins can view overview and audit logs without details', async ({ page }) => {
  const { auth, firestore } = getEmulatorAdminServices()
  const email = `admin-audit-view-${Date.now()}@example.test`
  const password = 'DisposableAdmin!123'
  const secretDetail = `superadmin-only-${Date.now()}`
  const adminUser = await auth.createUser({ email, password, displayName: 'Audit Viewer' })
  const profileRef = firestore.collection('admins').doc(adminUser.uid)
  const auditRef = firestore.collection('auditLogs').doc()

  try {
    await profileRef.set({
      name: 'Audit Viewer',
      email,
      role: 'admin',
      active: true,
      createdAt: new Date(),
      lastActive: new Date(),
    })
    await auditRef.set({
      actorUid: adminUser.uid,
      actorEmail: email,
      action: 'test_audit',
      targetId: 'audit-view-target',
      targetType: 'test',
      result: 'success',
      details: secretDetail,
      timestamp: new Date(),
    })

    await signInAs(page, email, password)
    await expect(page.getByRole('heading', { name: 'Account overview' })).toBeVisible()
    await page.getByRole('link', { name: 'Audit log' }).click()
    await expect(page.getByRole('heading', { name: 'Audit log' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: 'Details' })).toHaveCount(0)
    await expect(page.getByText(secretDetail)).toHaveCount(0)

    await page.getByTestId('logout-btn').click()
    await signIn(page)
    await page.getByRole('link', { name: 'Audit log' }).click()
    await expect(page.getByRole('columnheader', { name: 'Details' })).toBeVisible()
    await expect(page.getByText(secretDetail)).toBeVisible()
  } finally {
    await auditRef.delete()
    await profileRef.delete()
    await auth.deleteUser(adminUser.uid)
  }
})
