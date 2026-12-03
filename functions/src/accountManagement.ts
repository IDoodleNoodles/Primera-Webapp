import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

initializeApp()

const DELETION_WINDOW_MS = 10 * 24 * 60 * 60 * 1000

type AdminRole = 'admin' | 'superadmin'
type AccountType = 'admin' | 'user'
type Actor = { uid: string; email?: string }
type LifecycleRequest = {
  action?: unknown
  uid?: unknown
  name?: unknown
  email?: unknown
  username?: unknown
  role?: unknown
  active?: unknown
}

function requiredString(value: unknown, field: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpsError('invalid-argument', `${field} is required.`)
  }
  return value.trim()
}

function optionalString(value: unknown, field: string) {
  if (typeof value !== 'string') throw new HttpsError('invalid-argument', `${field} must be a string.`)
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

async function requireActiveAdmin(uid: string): Promise<AdminRole> {
  const profile = await getFirestore().doc(`admins/${uid}`).get()
  if (!profile.exists || profile.get('active') !== true) {
    throw new HttpsError('permission-denied', 'An active administrator profile is required.')
  }
  const role = profile.get('role')
  if (role !== 'admin' && role !== 'superadmin') {
    throw new HttpsError('permission-denied', 'A valid administrator role is required.')
  }
  return role
}

function requireRole(actual: AdminRole, expected: AdminRole) {
  if (actual !== expected) {
    throw new HttpsError('permission-denied', `Only ${expected === 'superadmin' ? 'superadmins' : 'admins'} can perform this operation.`)
  }
}

function addAudit(
  batch: FirebaseFirestore.WriteBatch,
  actor: Actor,
  action: string,
  targetUid: string,
  targetType: string,
  details: Record<string, string> = {},
) {
  const ref = getFirestore().collection('auditLogs').doc()
  batch.set(ref, {
    actorUid: actor.uid,
    actorEmail: actor.email ?? '',
    action,
    targetId: targetUid,
    targetType,
    result: 'success',
    details: JSON.stringify(details),
    timestamp: FieldValue.serverTimestamp(),
  })
}

function deletionRef(type: AccountType, uid: string) {
  return getFirestore().collection('accountDeletionRequests').doc(`${type}_${uid}`)
}

function deletionRecord(
  actor: Actor,
  type: AccountType,
  uid: string,
  name: string,
  email: string,
  wasActive: boolean,
) {
  return {
    accountType: type,
    targetUid: uid,
    targetName: name,
    targetEmail: email,
    requestedByUid: actor.uid,
    requestedByEmail: actor.email ?? '',
    requestedAt: FieldValue.serverTimestamp(),
    deleteAfter: Timestamp.fromMillis(Date.now() + DELETION_WINDOW_MS),
    wasActive,
    status: 'pending',
  }
}

async function createAdminAccount(actor: Actor, name: string, email: string, role: AdminRole) {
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
  addAudit(batch, actor, 'create', uid, 'adminAccount', { targetEmail: email, role })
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

async function updateAdminAccount(actor: Actor, uid: string, name: string, email: string, role: AdminRole) {
  const firestore = getFirestore()
  const profileRef = firestore.doc(`admins/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists) throw new HttpsError('not-found', 'Admin profile not found.')
  if ((await deletionRef('admin', uid).get()).exists) {
    throw new HttpsError('failed-precondition', 'Cancel the pending deletion before editing this account.')
  }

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
  addAudit(batch, actor, 'edit', uid, 'adminAccount', { targetEmail: email, role })
  try {
    await batch.commit()
  } catch (error) {
    try {
      await auth.updateUser(uid, { email: before.email, displayName: before.displayName })
    } catch (rollbackError) {
      logger.error('Firestore update failed and the Authentication update could not be rolled back.', { code: getErrorCode(rollbackError) })
      throw new HttpsError('internal', 'Firestore update failed and Authentication rollback failed; verify both records.')
    }
    authFailure('The Firestore profile update failed; the Authentication update was rolled back.', error)
  }
}

async function setAdminAccountStatus(actor: Actor, uid: string, active: boolean) {
  if (!active && uid === actor.uid) {
    throw new HttpsError('failed-precondition', 'You cannot disable your own administrator account.')
  }
  const firestore = getFirestore()
  const profileRef = firestore.doc(`admins/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists) throw new HttpsError('not-found', 'Admin profile not found.')
  if ((await deletionRef('admin', uid).get()).exists) {
    throw new HttpsError('failed-precondition', 'Cancel the pending deletion before changing this account status.')
  }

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
  addAudit(batch, actor, 'status_change', uid, 'adminAccount', {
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

async function requestDeletion(actor: Actor, type: AccountType, uid: string) {
  if (uid === actor.uid) throw new HttpsError('failed-precondition', 'You cannot request deletion of your own account.')
  const firestore = getFirestore()
  const requestRef = deletionRef(type, uid)
  if ((await requestRef.get()).exists) throw new HttpsError('already-exists', 'A deletion request is already pending.')

  const profileRef = firestore.doc(`${type === 'admin' ? 'admins' : 'accountSummaries'}/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists) throw new HttpsError('not-found', `${type === 'admin' ? 'Admin' : 'User'} account not found.`)

  let authUser
  try {
    authUser = await getAuth().getUser(uid)
    await getAuth().updateUser(uid, { disabled: true })
  } catch (error) {
    authFailure('The account could not be disabled for deletion.', error)
  }

  const wasActive = type === 'admin'
    ? profile.get('active') === true && !authUser.disabled
    : profile.get('status') === 'active' && !authUser.disabled
  const batch = firestore.batch()
  batch.set(requestRef, deletionRecord(
    actor,
    type,
    uid,
    String(profile.get('name') ?? ''),
    String(profile.get('email') ?? ''),
    wasActive,
  ))
  batch.update(profileRef, type === 'admin' ? { active: false } : { status: 'disabled' })
  addAudit(batch, actor, 'deletion_requested', uid, `${type}Account`)
  try {
    await batch.commit()
  } catch (error) {
    try {
      await getAuth().updateUser(uid, { disabled: authUser.disabled })
    } catch (rollbackError) {
      logger.error('Deletion request failed and Authentication status could not be restored.', { code: getErrorCode(rollbackError) })
      throw new HttpsError('internal', 'Deletion request failed and Authentication rollback failed; verify the account status.')
    }
    authFailure('The deletion request could not be saved; Authentication status was restored.', error)
  }
}

async function cancelDeletion(actor: Actor, type: AccountType, uid: string) {
  const firestore = getFirestore()
  const requestRef = deletionRef(type, uid)
  const profileRef = firestore.doc(`${type === 'admin' ? 'admins' : 'accountSummaries'}/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists) throw new HttpsError('not-found', 'Account profile not found.')

  const requestData = await firestore.runTransaction(async (transaction) => {
    const request = await transaction.get(requestRef)
    if (!request.exists || request.get('status') !== 'pending') {
      throw new HttpsError('not-found', 'Cancelable deletion request not found.')
    }
    const deleteAfter = request.get('deleteAfter')
    if (!(deleteAfter instanceof Timestamp)) {
      throw new HttpsError('failed-precondition', 'The deletion request has an invalid grace-period deadline.')
    }
    if (deleteAfter.toMillis() <= Date.now()) {
      throw new HttpsError('failed-precondition', 'The 10-day cancellation period has ended.')
    }
    transaction.update(requestRef, { status: 'cancelling' })
    return request.data()
  })
  if (!requestData) throw new HttpsError('internal', 'The deletion request could not be loaded.')
  const restoreActive = requestData.wasActive === true
  let authUser
  try {
    authUser = await getAuth().getUser(uid)
    await getAuth().updateUser(uid, { disabled: !restoreActive })
  } catch (error) {
    try {
      await requestRef.update({ status: 'pending' })
    } catch (resetError) {
      logger.error('Deletion cancellation failed and its request could not be reopened.', { code: getErrorCode(resetError) })
      throw new HttpsError('internal', 'Cancellation failed and the deletion request could not be restored; contact a superadmin.')
    }
    authFailure('The account could not be restored after cancellation.', error)
  }

  const batch = firestore.batch()
  batch.delete(requestRef)
  batch.update(profileRef, type === 'admin' ? { active: restoreActive } : { status: restoreActive ? 'active' : 'disabled' })
  addAudit(batch, actor, 'deletion_cancelled', uid, `${type}Account`)
  try {
    await batch.commit()
  } catch (error) {
    try {
      await getAuth().updateUser(uid, { disabled: authUser.disabled })
    } catch (rollbackError) {
      logger.error('Deletion cancellation failed and Authentication status could not be restored.', { code: getErrorCode(rollbackError) })
      throw new HttpsError('internal', 'Deletion cancellation failed and Authentication rollback failed; verify the account status.')
    }
    try {
      await requestRef.update({ status: 'pending' })
    } catch (resetError) {
      logger.error('Deletion cancellation failed and its request could not be reopened.', { code: getErrorCode(resetError) })
      throw new HttpsError('internal', 'Cancellation failed and the deletion request could not be restored; contact a superadmin.')
    }
    authFailure('The deletion cancellation could not be saved; Authentication status was restored.', error)
  }
}

async function deleteMatchingDocuments(collectionName: string, field: string, uid: string) {
  const firestore = getFirestore()
  while (true) {
    const snapshot = await firestore.collection(collectionName).where(field, '==', uid).limit(400).get()
    if (snapshot.empty) return
    const batch = firestore.batch()
    snapshot.docs.forEach((document) => batch.delete(document.ref))
    await batch.commit()
  }
}

async function deleteDoctorAssignments(uid: string) {
  const firestore = getFirestore()
  const doctorRefs = await firestore.collection('doctors').listDocuments()
  for (let offset = 0; offset < doctorRefs.length; offset += 400) {
    const batch = firestore.batch()
    doctorRefs.slice(offset, offset + 400).forEach((doctorRef) => {
      batch.delete(doctorRef.collection('assignedPatients').doc(uid))
    })
    await batch.commit()
  }
}

async function finalizeDeletion(actor: Actor, type: AccountType, uid: string) {
  const firestore = getFirestore()
  const requestRef = deletionRef(type, uid)
  const requestData = await firestore.runTransaction(async (transaction) => {
    const request = await transaction.get(requestRef)
    if (!request.exists || !['pending', 'finalizing'].includes(String(request.get('status')))) {
      throw new HttpsError('not-found', 'Pending deletion request not found.')
    }
    const deleteAfter = request.get('deleteAfter')
    if (!(deleteAfter instanceof Timestamp) || deleteAfter.toMillis() > Date.now()) {
      throw new HttpsError('failed-precondition', 'The 10-day deletion grace period has not ended.')
    }
    if (request.get('status') === 'pending') transaction.update(requestRef, { status: 'finalizing' })
    return request.data()
  })
  if (!requestData) throw new HttpsError('internal', 'The deletion request could not be loaded.')

  if (type === 'admin') {
    const profileRef = firestore.doc(`admins/${uid}`)
    try {
      await getAuth().deleteUser(uid)
    } catch (error) {
      if (!isAuthUserNotFound(error)) authFailure('The Firebase Authentication user could not be deleted.', error)
    }
    const batch = firestore.batch()
    batch.delete(profileRef)
    batch.delete(requestRef)
    addAudit(batch, actor, 'deletion_finalized', uid, 'adminAccount')
    await batch.commit()
    return
  }

  const userRef = firestore.doc(`users/${uid}`)
  await firestore.recursiveDelete(userRef)
  await firestore.doc(`accountSummaries/${uid}`).delete()
  await Promise.all([
    deleteMatchingDocuments('checkins', 'userId', uid),
    deleteMatchingDocuments('goals', 'userId', uid),
    deleteMatchingDocuments('activity_logs', 'userId', uid),
    deleteMatchingDocuments('transcriptions', 'userId', uid),
    deleteMatchingDocuments('alerts', 'patientId', uid),
    deleteMatchingDocuments('doctorLinkRequests', 'patientId', uid),
    deleteMatchingDocuments('assignments', 'patientId', uid),
    deleteMatchingDocuments('assignments', 'userId', uid),
    deleteMatchingDocuments('reports', 'patientId', uid),
    deleteMatchingDocuments('reports', 'userId', uid),
    deleteDoctorAssignments(uid),
  ])
  try {
    await getAuth().deleteUser(uid)
  } catch (error) {
    if (!isAuthUserNotFound(error)) authFailure('The Firebase Authentication user could not be deleted.', error)
  }

  const batch = firestore.batch()
  batch.delete(requestRef)
  addAudit(batch, actor, 'deletion_finalized', uid, 'userAccount', { requestStatus: String(requestData.status) })
  await batch.commit()
}

export const manageAdminAccount = onCall(async (request) => {
  const actorUid = request.auth?.uid
  if (!actorUid) throw new HttpsError('unauthenticated', 'Sign in as an administrator.')
  requireRole(await requireActiveAdmin(actorUid), 'superadmin')

  const data = request.data as LifecycleRequest
  if (data === null || typeof data !== 'object') throw new HttpsError('invalid-argument', 'A lifecycle action is required.')
  const action = data.action
  const actor = { uid: actorUid, email: request.auth?.token.email }
  const uid = action === 'create' ? '' : requiredString(data.uid, 'UID')
  switch (action) {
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
        uid,
        requiredString(data.name, 'Name'),
        requiredString(data.email, 'Email').toLowerCase(),
        requiredRole(data.role),
      )
      return
    case 'setStatus':
      if (typeof data.active !== 'boolean') throw new HttpsError('invalid-argument', 'Active status must be a boolean.')
      await setAdminAccountStatus(actor, uid, data.active)
      return
    case 'requestDeletion':
      await requestDeletion(actor, 'admin', uid)
      return
    case 'cancelDeletion':
      await cancelDeletion(actor, 'admin', uid)
      return
    case 'finalizeDeletion':
      await finalizeDeletion(actor, 'admin', uid)
      return
    default:
      throw new HttpsError('invalid-argument', 'Unsupported admin lifecycle action.')
  }
})

export const manageUserAccount = onCall(async (request) => {
  const actorUid = request.auth?.uid
  if (!actorUid) throw new HttpsError('unauthenticated', 'Sign in as an administrator.')
  const role = await requireActiveAdmin(actorUid)

  const data = request.data as LifecycleRequest
  if (data === null || typeof data !== 'object') throw new HttpsError('invalid-argument', 'A lifecycle action is required.')
  const actor = { uid: actorUid, email: request.auth?.token.email }
  const action = data.action
  const uid = requiredString(data.uid, 'UID')
  const firestore = getFirestore()
  const profileRef = firestore.doc(`accountSummaries/${uid}`)
  const profile = await profileRef.get()
  if (!profile.exists && action !== 'finalizeDeletion') throw new HttpsError('not-found', 'User account not found.')

  switch (action) {
    case 'update':
      requireRole(role, 'admin')
      if ((await deletionRef('user', uid).get()).exists) throw new HttpsError('failed-precondition', 'Cancel the pending deletion before editing this account.')
      {
        const name = requiredString(data.name, 'Name')
        const username = optionalString(data.username, 'Username')
        const batch = firestore.batch()
        batch.update(profileRef, { name, username, nameLower: name.toLowerCase() })
        addAudit(batch, actor, 'edit', uid, 'userAccount')
        await batch.commit()
      }
      return
    case 'setStatus':
      requireRole(role, 'admin')
      if (typeof data.active !== 'boolean') throw new HttpsError('invalid-argument', 'Active status must be a boolean.')
      if ((await deletionRef('user', uid).get()).exists) throw new HttpsError('failed-precondition', 'Cancel the pending deletion before changing this account status.')
      {
        let before
        try {
          before = await getAuth().getUser(uid)
          await getAuth().updateUser(uid, { disabled: !data.active })
        } catch (error) {
          authFailure('The Firebase Authentication status could not be updated.', error)
        }
        const batch = firestore.batch()
        batch.update(profileRef, { status: data.active ? 'active' : 'disabled' })
        addAudit(batch, actor, 'status_change', uid, 'userAccount', { new: data.active ? 'active' : 'disabled' })
        try {
          await batch.commit()
        } catch (error) {
          try {
            await getAuth().updateUser(uid, { disabled: before.disabled })
          } catch (rollbackError) {
            logger.error('User summary status update failed and Authentication status could not be rolled back.', { code: getErrorCode(rollbackError) })
            throw new HttpsError('internal', 'User summary status update failed and Authentication rollback failed; verify both records.')
          }
          authFailure('The user summary status could not be saved; Authentication status was restored.', error)
        }
      }
      return
    case 'requestDeletion':
      requireRole(role, 'admin')
      await requestDeletion(actor, 'user', uid)
      return
    case 'cancelDeletion':
      requireRole(role, 'admin')
      await cancelDeletion(actor, 'user', uid)
      return
    case 'finalizeDeletion':
      requireRole(role, 'superadmin')
      await finalizeDeletion(actor, 'user', uid)
      return
    default:
      throw new HttpsError('invalid-argument', 'Unsupported user lifecycle action.')
  }
})

function serializeAuditLog(snapshot: FirebaseFirestore.QueryDocumentSnapshot, includeDetails: boolean) {
  const data = snapshot.data()
  const timestamp = data.timestamp
  return {
    id: snapshot.id,
    actorUid: String(data.actorUid ?? ''),
    actorEmail: String(data.actorEmail ?? ''),
    action: String(data.action ?? ''),
    targetId: String(data.targetId ?? ''),
    targetType: String(data.targetType ?? ''),
    timestamp: timestamp instanceof Timestamp ? timestamp.toDate().toISOString() : '',
    result: String(data.result ?? ''),
    ...(includeDetails ? { details: String(data.details ?? '') } : {}),
  }
}

export const getAdminDashboard = onCall(async (request) => {
  const actorUid = request.auth?.uid
  if (!actorUid) throw new HttpsError('unauthenticated', 'Sign in as an administrator.')
  const role = await requireActiveAdmin(actorUid)

  const firestore = getFirestore()
  const [total, active, disabled, recent] = await Promise.all([
    firestore.collection('admins').count().get(),
    firestore.collection('admins').where('active', '==', true).count().get(),
    firestore.collection('admins').where('active', '==', false).count().get(),
    firestore.collection('auditLogs').orderBy('timestamp', 'desc').limit(10).get(),
  ])
  return {
    totalAdminAccounts: total.data().count,
    activeAdminAccounts: active.data().count,
    disabledAdminAccounts: disabled.data().count,
    recentAuditLogs: recent.docs.map((snapshot) => serializeAuditLog(snapshot, role === 'superadmin')),
  }
})

export const getAdminAuditLogs = onCall(async (request) => {
  const actorUid = request.auth?.uid
  if (!actorUid) throw new HttpsError('unauthenticated', 'Sign in as an administrator.')
  const role = await requireActiveAdmin(actorUid)
  const data = request.data as { filter?: unknown }
  if (data === null || typeof data !== 'object') throw new HttpsError('invalid-argument', 'Audit filter must be an object.')
  const filter = data.filter === undefined ? '' : optionalString(data.filter, 'Filter').toLowerCase()

  const snapshots = await getFirestore().collection('auditLogs').orderBy('timestamp', 'desc').limit(100).get()
  return snapshots.docs
    .map((snapshot) => serializeAuditLog(snapshot, role === 'superadmin'))
    .filter((log) => !filter
      || `${log.action} ${log.targetId} ${log.targetType} ${log.result}`.toLowerCase().includes(filter))
})
