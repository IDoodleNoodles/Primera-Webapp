import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

initializeApp()

type AdminRole = 'admin' | 'superadmin'
type LifecycleAction = 'create' | 'update' | 'setStatus' | 'delete'

type LifecycleRequest = {
  action?: unknown
  uid?: unknown
  name?: unknown
  email?: unknown
  role?: unknown
  active?: unknown
}

function requiredString(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpsError('invalid-argument', `${field} is required.`)
  }
  return value.trim()
}

function requiredRole(value: unknown): AdminRole {
  if (value !== 'admin' && value !== 'superadmin') {
    throw new HttpsError('invalid-argument', 'Role must be admin or superadmin.')
  }
  return value
}

function isAuthUserNotFound(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'auth/user-not-found'
}

function getErrorCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : 'unknown'
}

function authFailure(message: string, error: unknown): never {
  logger.error(message, { code: getErrorCode(error) })
  throw new HttpsError('internal', message)
}

async function requireActiveAdmin(uid: string) {
  const profile = await getFirestore().doc(`admins/${uid}`).get()
  if (!profile.exists || profile.get('active') !== true) {
    throw new HttpsError('permission-denied', 'An active administrator profile is required.')
  }
}

function addAudit(
  batch: FirebaseFirestore.WriteBatch,
  actor: { uid: string; email?: string },
  action: string,
  targetUid: string,
  details: Record<string, string>,
) {
  const ref = getFirestore().collection('auditLogs').doc()
  batch.set(ref, {
    actorUid: actor.uid,
    actorEmail: actor.email ?? '',
    action,
    targetId: targetUid,
    targetType: 'adminAccount',
    result: 'success',
    details: JSON.stringify(details),
    timestamp: FieldValue.serverTimestamp(),
  })
}

async function createAdminAccount(
  actor: { uid: string; email?: string },
  name: string,
  email: string,
  role: AdminRole,
) {
  const auth = getAuth()
  let uid: string
  try {
    uid = (await auth.createUser({ email, displayName: name, disabled: false })).uid
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'A Firebase Authentication user with that email already exists.')
    }
    authFailure('Could not create the Firebase Authentication user.', error)
  }

  const firestore = getFirestore()
  const profileRef = firestore.doc(`admins/${uid}`)
  if ((await profileRef.get()).exists) {
    try {
      await auth.deleteUser(uid)
    } catch (cleanupError) {
      logger.error('An existing admin profile matched a newly created Auth UID and cleanup failed.', { code: getErrorCode(cleanupError) })
      throw new HttpsError('internal', 'The generated Auth user collided with an existing admin profile and could not be cleaned up.')
    }
    throw new HttpsError('already-exists', 'The generated Auth UID already has an admin profile.')
  }

  const batch = firestore.batch()
  const now = FieldValue.serverTimestamp()
  batch.set(profileRef, { name, email, role, active: true, createdAt: now, lastActive: now })
  addAudit(batch, actor, 'create', uid, { targetEmail: email, role })
  try {
    await batch.commit()
  } catch (error) {
    try {
      await auth.deleteUser(uid)
    } catch (cleanupError) {
      logger.error('Firestore create failed and the new Authentication user could not be rolled back.', { code: getErrorCode(cleanupError) })
      throw new HttpsError('internal', 'The Authentication user was created, but Firestore setup and cleanup both failed.')
    }
    authFailure('The Firestore profile could not be created; the new Authentication user was rolled back.', error)
  }
  return uid
}

async function updateAdminAccount(
  actor: { uid: string; email?: string },
  uid: string,
  name: string,
  email: string,
  role: AdminRole,
) {
  const firestore = getFirestore()
  const profileRef = firestore.doc(`admins/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists) throw new HttpsError('not-found', 'Admin profile not found.')

  const auth = getAuth()
  let before
  try {
    before = await auth.getUser(uid)
    await auth.updateUser(uid, { email, displayName: name })
  } catch (error) {
    authFailure('The Firebase Authentication user could not be updated.', error)
  }

  const batch = firestore.batch()
  batch.update(profileRef, { name, email, role })
  addAudit(batch, actor, 'edit', uid, { targetEmail: email, role })
  try {
    await batch.commit()
  } catch (error) {
    try {
      await auth.updateUser(uid, {
        email: before.email,
        displayName: before.displayName,
      })
    } catch (rollbackError) {
      logger.error('Firestore update failed and the Authentication update could not be rolled back.', { code: getErrorCode(rollbackError) })
      throw new HttpsError('internal', 'Firestore update failed and Authentication rollback failed; verify both records.')
    }
    authFailure('The Firestore profile update failed; the Authentication update was rolled back.', error)
  }
}

async function setAdminAccountStatus(
  actor: { uid: string; email?: string },
  uid: string,
  active: boolean,
) {
  if (!active && uid === actor.uid) {
    throw new HttpsError('failed-precondition', 'You cannot disable your own administrator account.')
  }

  const firestore = getFirestore()
  const profileRef = firestore.doc(`admins/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists) throw new HttpsError('not-found', 'Admin profile not found.')

  const auth = getAuth()
  let before
  try {
    before = await auth.getUser(uid)
    await auth.updateUser(uid, { disabled: !active })
  } catch (error) {
    authFailure('The Firebase Authentication status could not be updated.', error)
  }

  const batch = firestore.batch()
  batch.update(profileRef, { active })
  addAudit(batch, actor, 'status_change', uid, {
    old: profile.get('active') === true ? 'active' : 'disabled',
    new: active ? 'active' : 'disabled',
  })
  try {
    await batch.commit()
  } catch (error) {
    try {
      await auth.updateUser(uid, { disabled: before.disabled })
    } catch (rollbackError) {
      logger.error('Firestore status update failed and the Authentication status could not be rolled back.', { code: getErrorCode(rollbackError) })
      throw new HttpsError('internal', 'Firestore status update failed and Authentication rollback failed; verify both records.')
    }
    authFailure('The Firestore status update failed; the Authentication status was rolled back.', error)
  }
}

async function deleteAdminAccount(
  actor: { uid: string; email?: string },
  uid: string,
) {
  if (uid === actor.uid) {
    throw new HttpsError('failed-precondition', 'You cannot delete your own administrator account.')
  }

  const firestore = getFirestore()
  const profileRef = firestore.doc(`admins/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists) throw new HttpsError('not-found', 'Admin profile not found.')

  try {
    await getAuth().deleteUser(uid)
  } catch (error) {
    if (!isAuthUserNotFound(error)) {
      authFailure('The Firebase Authentication user could not be deleted.', error)
    }
  }

  const batch = firestore.batch()
  batch.delete(profileRef)
  addAudit(batch, actor, 'delete', uid, { targetEmail: String(profile.get('email') ?? '') })
  try {
    await batch.commit()
  } catch (error) {
    authFailure('The Authentication user was deleted, but Firestore cleanup failed; retry the deletion.', error)
  }
}

export const manageAdminAccount = onCall(async (request) => {
  const actorUid = request.auth?.uid
  if (!actorUid) throw new HttpsError('unauthenticated', 'Sign in as an administrator.')
  await requireActiveAdmin(actorUid)

  const data = request.data as LifecycleRequest
  if (data === null || typeof data !== 'object') {
    throw new HttpsError('invalid-argument', 'A lifecycle action is required.')
  }
  const action = data.action
  if (action !== 'create' && action !== 'update' && action !== 'setStatus' && action !== 'delete') {
    throw new HttpsError('invalid-argument', 'Unsupported admin lifecycle action.')
  }

  const actor = { uid: actorUid, email: request.auth?.token.email }
  switch (action satisfies LifecycleAction) {
    case 'create':
      return {
        uid: await createAdminAccount(
          actor,
          requiredString(data.name, 'Name'),
          requiredString(data.email, 'Email').toLowerCase(),
          requiredRole(data.role),
        ),
      }
    case 'update':
      await updateAdminAccount(
        actor,
        requiredString(data.uid, 'UID'),
        requiredString(data.name, 'Name'),
        requiredString(data.email, 'Email').toLowerCase(),
        requiredRole(data.role),
      )
      return
    case 'setStatus':
      if (typeof data.active !== 'boolean') throw new HttpsError('invalid-argument', 'Active status must be a boolean.')
      await setAdminAccountStatus(actor, requiredString(data.uid, 'UID'), data.active)
      return
    case 'delete':
      await deleteAdminAccount(actor, requiredString(data.uid, 'UID'))
      return
  }
})
