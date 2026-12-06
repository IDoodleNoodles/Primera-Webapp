import {
  collection,
  doc,
  getDocs,
  getDoc,
  getCountFromServer,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  addDoc,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth, db, firebaseConfigured } from '../firebase'
import type { AdminAccount, AuditLog, UserAccount } from '../types'

export type AdminDashboard = {
  totalAdminAccounts: number
  activeAdminAccounts: number
  disabledAdminAccounts: number
  recentAuditLogs: AuditLog[]
}

export type AccountCursor = { name: QueryDocumentSnapshot<DocumentData> | null }

export type UserAccountCursor = { name: QueryDocumentSnapshot<DocumentData> | null }

export type AdminAccountPage = {
  accounts: AdminAccount[]
  nextCursor: AccountCursor | null
}

export type UserAccountPage = {
  accounts: UserAccount[]
  nextCursor: UserAccountCursor | null
}

function requireFirebase() {
  if (!firebaseConfigured || !db || !auth || !auth.currentUser) throw new Error('Firebase is not configured or the session has expired.')
  return { firestore: db, firebaseAuth: auth, currentUser: auth.currentUser }
}

function toDateString(value: unknown) {
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') return value.toDate().toISOString()
  return typeof value === 'string' ? value : ''
}

function toAdminAccount(snapshot: QueryDocumentSnapshot<DocumentData>): AdminAccount {
  const data = snapshot.data()
  return {
    uid: snapshot.id,
    name: String(data.name ?? ''),
    email: String(data.email ?? ''),
    role: data.role === 'superadmin' ? 'superadmin' : 'admin',
    active: data.active === true,
    createdAt: toDateString(data.createdAt),
    lastActive: toDateString(data.lastActive),
  }
}

function toUserAccount(snapshot: QueryDocumentSnapshot<DocumentData>): UserAccount {
  const data = snapshot.data()
  return {
    uid: snapshot.id,
    name: String(data.name ?? ''),
    username: String(data.username ?? ''),
    email: String(data.email ?? ''),
    status: data.status === 'disabled' ? 'disabled' : 'active',
    createdAt: toDateString(data.createdAt),
    lastActive: toDateString(data.lastActive),
  }
}

async function writeAudit(action: string, targetId: string, targetType: string, result: string, details: string) {
  const { firestore, currentUser } = requireFirebase()
  await addDoc(collection(firestore, 'auditLogs'), {
    actorUid: currentUser.uid,
    actorEmail: currentUser.email ?? '',
    action,
    targetId,
    targetType,
    result,
    details,
    timestamp: serverTimestamp(),
  })
}

export async function recordLogin() {
  await writeAudit('login', 'admin-portal', 'portal', 'success', '')
}

export async function recordLogout() {
  await writeAudit('logout', 'admin-portal', 'portal', 'success', '')
}

export async function recordUnauthorizedAccess() {
  await writeAudit('unauthorized_access', 'admin-portal', 'portal', 'denied', '')
}

export async function fetchAdminDashboard(): Promise<AdminDashboard> {
  const { firestore } = requireFirebase()
  const [total, active, disabled, recent] = await Promise.all([
    getCountFromServer(collection(firestore, 'admins')),
    getCountFromServer(query(collection(firestore, 'admins'), where('active', '==', true))),
    getCountFromServer(query(collection(firestore, 'admins'), where('active', '==', false))),
    getDocs(query(collection(firestore, 'auditLogs'), orderBy('timestamp', 'desc'), limit(10))),
  ])
  return {
    totalAdminAccounts: total.data().count,
    activeAdminAccounts: active.data().count,
    disabledAdminAccounts: disabled.data().count,
    recentAuditLogs: recent.docs.map((snapshot) => toAuditLog(snapshot)),
  }
}

export async function fetchAdminAccounts(search = '', cursor: AccountCursor | null = null): Promise<AdminAccountPage> {
  const { firestore } = requireFirebase()
  const normalized = search.trim().toLowerCase()
  const summaries = normalized
    ? await getDocs(query(collection(firestore, 'admins'), orderBy('name'), limit(500)))
    : await getDocs(query(
        collection(firestore, 'admins'),
        orderBy('name'),
        ...(cursor?.name ? [startAfter(cursor.name)] : []),
        limit(20),
      ))
  const documents = normalized
    ? summaries.docs.filter((snapshot) => {
        const data = snapshot.data()
        return [data.name, data.email, data.role]
          .some((value) => String(value ?? '').toLowerCase().includes(normalized))
      })
    : summaries.docs
  await writeAudit(normalized ? 'search_view' : 'list_view', normalized || 'admin-list', 'admins', 'success', normalized)
  return {
    accounts: documents.slice(0, 20).map(toAdminAccount),
    nextCursor: normalized
      ? null
      : { name: summaries.docs.at(-1) ?? null },
  }
}

export async function fetchUserAccounts(search = '', cursor: UserAccountCursor | null = null): Promise<UserAccountPage> {
  const { firestore } = requireFirebase()
  const normalized = search.trim().toLowerCase()
  const summaries = normalized
    ? await getDocs(query(collection(firestore, 'accountSummaries'), orderBy('name'), limit(500)))
    : await getDocs(query(
        collection(firestore, 'accountSummaries'),
        orderBy('name'),
        ...(cursor?.name ? [startAfter(cursor.name)] : []),
        limit(20),
      ))
  const documents = normalized
    ? summaries.docs.filter((snapshot) => {
        const data = snapshot.data()
        return [data.name, data.email, data.username]
          .some((value) => String(value ?? '').toLowerCase().includes(normalized))
      })
    : summaries.docs
  await writeAudit(normalized ? 'search_view' : 'list_view', normalized || 'user-list', 'users', 'success', normalized)
  return {
    accounts: documents.slice(0, 20).map(toUserAccount),
    nextCursor: normalized ? null : { name: summaries.docs.at(-1) ?? null },
  }
}

export async function resetAdminPassword(uid: string) {
  const { firestore, firebaseAuth } = requireFirebase()
  const admin = await getDoc(doc(firestore, 'admins', uid))
  if (!admin.exists()) throw new Error('Admin account not found.')
  const email = String(admin.data().email ?? '')
  if (!email) throw new Error('The administrator account has no email address.')
  await sendPasswordResetEmail(firebaseAuth, email)
  await writeAudit('PASSWORD_RESET_ISSUED', uid, 'adminAccount', 'success', JSON.stringify({ targetEmail: email }))
}

export async function updateUserAccount(uid: string, fields: { name: string; username: string }) {
  const { firestore } = requireFirebase()
  const name = fields.name.trim()
  const username = fields.username.trim()
  await updateDoc(doc(firestore, 'accountSummaries', uid), {
    name,
    username,
    nameLower: name.toLowerCase(),
  })
  try {
    await writeAudit('edit', uid, 'userAccount', 'success', '')
  } catch (error) {
    throw new Error('The account summary was updated, but its audit entry could not be saved.', { cause: error })
  }
}

export async function resetUserPassword(uid: string) {
  const { firestore, firebaseAuth } = requireFirebase()
  const user = await getDoc(doc(firestore, 'accountSummaries', uid))
  if (!user.exists()) throw new Error('User account not found.')
  const email = String(user.data().email ?? '')
  if (!email) throw new Error('The user account has no email address.')
  await sendPasswordResetEmail(firebaseAuth, email)
  await writeAudit('PASSWORD_RESET_ISSUED', uid, 'userAccount', 'success', JSON.stringify({ targetEmail: email }))
}

export async function fetchAuditLogs(filter = ''): Promise<AuditLog[]> {
  const normalized = filter.trim().toLowerCase()
  const { firestore } = requireFirebase()
  const snapshots = await getDocs(query(collection(firestore, 'auditLogs'), orderBy('timestamp', 'desc'), limit(100)))
  const logs = snapshots.docs
    .map((snapshot) => toAuditLog(snapshot))
    .filter((log) => !normalized
      || `${log.action} ${log.targetId} ${log.targetType} ${log.result}`.toLowerCase().includes(normalized))
  await writeAudit(normalized ? 'search_view' : 'list_view', normalized || 'audit-list', 'auditLogs', 'success', normalized)
  return logs
}

export async function recordAuditExport(filter: string, rowCount: number) {
  await writeAudit('csv_export', 'auditLogs', 'auditLogs', 'success', JSON.stringify({ filter, rowCount }))
}

function toAuditLog(snapshot: QueryDocumentSnapshot<DocumentData>): AuditLog {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    actorUid: String(data.actorUid ?? ''),
    actorEmail: String(data.actorEmail ?? ''),
    action: String(data.action ?? ''),
    targetId: String(data.targetId ?? ''),
    targetType: String(data.targetType ?? ''),
    timestamp: toDateString(data.timestamp),
    result: String(data.result ?? ''),
    details: String(data.details ?? ''),
  }
}
