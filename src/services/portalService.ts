import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  getDoc,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  addDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { sendPasswordResetEmail } from 'firebase/auth'
import { httpsCallable } from 'firebase/functions'
import { auth, db, firebaseConfigured, functions } from '../firebase'
import type { AdminAccount, AuditLog } from '../types'

export type AdminDashboard = {
  totalAdminAccounts: number
  activeAdminAccounts: number
  disabledAdminAccounts: number
  recentAuditLogs: AuditLog[]
}

export type AccountCursor = { name: QueryDocumentSnapshot<DocumentData> | null }

export type AdminAccountPage = {
  accounts: AdminAccount[]
  nextCursor: AccountCursor | null
}

function requireFirebase() {
  if (!firebaseConfigured || !db || !auth || !auth.currentUser) throw new Error('Firebase is not configured or the session has expired.')
  return { firestore: db, firebaseAuth: auth, currentUser: auth.currentUser }
}

function requireAdminManagement() {
  const firebase = requireFirebase()
  if (!functions) throw new Error('Firebase Functions is not configured.')
  return { ...firebase, callableFunctions: functions }
}

async function manageAdminAccount<TResult = void>(data: Record<string, unknown>): Promise<TResult> {
  const { callableFunctions } = requireAdminManagement()
  const call = httpsCallable<Record<string, unknown>, TResult>(callableFunctions, 'manageAdminAccount')
  const response = await call(data)
  return response.data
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
    role: String(data.role ?? 'admin'),
    active: data.active === true,
    createdAt: toDateString(data.createdAt),
    lastActive: toDateString(data.lastActive),
  }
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
    recentAuditLogs: recent.docs.map(toAuditLog),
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

export async function createAdminAccount(fields: { name: string; email: string; role: 'admin' | 'superadmin' }) {
  const result = await manageAdminAccount<{ uid: string }>({
    action: 'create',
    name: fields.name.trim(),
    email: fields.email.trim().toLowerCase(),
    role: fields.role,
  })
  return result.uid
}

export async function updateAdminAccount(uid: string, fields: { name: string; email: string; role: 'admin' | 'superadmin' }) {
  await manageAdminAccount({
    action: 'update',
    uid,
    name: fields.name.trim(),
    email: fields.email.trim().toLowerCase(),
    role: fields.role,
  })
}

export async function deleteAdminAccount(uid: string) {
  await manageAdminAccount({ action: 'delete', uid })
}

export async function setAdminAccountStatus(uid: string, active: boolean) {
  await manageAdminAccount({ action: 'setStatus', uid, active })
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

export async function fetchAuditLogs(filter = ''): Promise<AuditLog[]> {
  const { firestore } = requireFirebase()
  const snapshots = await getDocs(query(collection(firestore, 'auditLogs'), orderBy('timestamp', 'desc'), limit(100)))
  const normalized = filter.trim().toLowerCase()
  const logs = snapshots.docs.map(toAuditLog).filter((log) => !normalized
    || `${log.action} ${log.targetId} ${log.targetType} ${log.result}`.toLowerCase().includes(normalized))
  await writeAudit(normalized ? 'search_view' : 'list_view', normalized || 'audit-list', 'auditLogs', 'success', normalized)
  return logs
}

export async function recordAuditExport(filter: string, rowCount: number) {
  await writeAudit('csv_export', 'auditLogs', 'auditLogs', 'success', JSON.stringify({ filter, rowCount }))
}
