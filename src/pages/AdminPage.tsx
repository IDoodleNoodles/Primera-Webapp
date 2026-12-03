import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  cancelAdminAccountDeletion,
  createAdminAccount,
  finalizeAdminAccountDeletion,
  fetchAdminDashboard,
  fetchAdminAccounts,
  fetchAuditLogs,
  recordAuditExport,
  resetAdminPassword,
  requestAdminAccountDeletion,
  setAdminAccountStatus,
  updateAdminAccount,
} from '../services/portalService'
import type { AccountCursor, AdminDashboard } from '../services/portalService'
import type { AdminAccount, AuditLog } from '../types'

type Section = 'overview' | 'accounts' | 'audit'

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? 'Not available' : date.toLocaleString()
}

function downloadCsv(logs: AuditLog[], includeDetails: boolean) {
  const headers = ['Actor', 'Action', 'Target', 'When', 'Result', ...(includeDetails ? ['Details'] : [])]
  const rows = [
    headers,
    ...logs.map((log) => [
      log.actorEmail,
      log.action,
      `${log.targetType}:${log.targetId}`,
      formatDate(log.timestamp),
      log.result,
      ...(includeDetails ? [log.details ?? ''] : []),
    ]),
  ]
  const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'primera-audit-log.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <section className="panel state-block state-error"><p>{message}</p><button className="button primary" onClick={retry}>Retry</button></section>
}

function Overview({ dashboard, showDetails }: { dashboard: AdminDashboard; showDetails: boolean }) {
  return (
    <div className="page">
      <header className="page-header"><div><p className="eyebrow">Admin portal</p><h2>Account overview</h2></div><Link className="button primary" to={showDetails ? '/admin/accounts' : '/admin/users'}>{showDetails ? 'Manage admin accounts' : 'Manage user accounts'}</Link></header>
      <section className="metric-grid" aria-label="Account summary">
        <article className="metric-card"><span>Total admin accounts</span><strong>{dashboard.totalAdminAccounts}</strong><small>Administrator profiles</small></article>
        <article className="metric-card"><span>Active admins</span><strong>{dashboard.activeAdminAccounts}</strong><small>Currently enabled</small></article>
        <article className="metric-card"><span>Disabled admins</span><strong>{dashboard.disabledAdminAccounts}</strong><small>Currently disabled</small></article>
      </section>
      <section className="panel">
        <div className="panel-heading"><div><p className="eyebrow">Audit log</p><h3>Recent activity</h3></div><Link className="button" to="/admin/audit">View all</Link></div>
        {dashboard.recentAuditLogs.length === 0 ? <div className="state-block"><p>No activity is available.</p></div> : <AuditTable logs={dashboard.recentAuditLogs} showDetails={showDetails} />}
      </section>
    </div>
  )
}

function AuditTable({ logs, showDetails }: { logs: AuditLog[]; showDetails: boolean }) {
  return <div className="admin-table-wrap" data-testid="audit-log-list"><table className="admin-table"><thead><tr><th>Actor</th><th>Action</th><th>Target</th><th>When</th><th>Result</th>{showDetails && <th>Details</th>}</tr></thead><tbody>{logs.map((log) => {
    let targetLabel = `${log.targetType}:${log.targetId}`
    if (showDetails && log.details && log.targetType === 'adminAccount') {
      try {
        const details = JSON.parse(log.details) as { targetEmail?: string }
        if (details.targetEmail) targetLabel = details.targetEmail
      } catch {
        targetLabel = log.targetId
      }
    }
    return <tr key={log.id} data-testid="audit-entry"><td>{log.actorEmail}</td><td>{log.action}</td><td>{targetLabel}</td><td>{formatDate(log.timestamp)}</td><td>{log.result}</td>{showDetails && <td>{log.details || '—'}</td>}</tr>
  })}</tbody></table></div>
}

function Accounts() {
  const [accounts, setAccounts] = useState<AdminAccount[]>([])
  const [nextCursor, setNextCursor] = useState<Awaited<ReturnType<typeof fetchAdminAccounts>>['nextCursor']>(null)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<AdminAccount | null>(null)
  const [fields, setFields] = useState({ name: '', email: '', role: 'admin' as 'admin' | 'superadmin' })
  const [creating, setCreating] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<AdminAccount | null>(null)
  const [pendingCancel, setPendingCancel] = useState<AdminAccount | null>(null)
  const [pendingFinalize, setPendingFinalize] = useState<AdminAccount | null>(null)
  const [pendingStatus, setPendingStatus] = useState<AdminAccount | null>(null)
  const [pendingReset, setPendingReset] = useState<AdminAccount | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const requestRef = useRef(0)

  const load = useCallback(async (pageCursor: AccountCursor | null = null) => {
    const requestId = ++requestRef.current
    setLoading(true); setError('')
    try {
      const page = await fetchAdminAccounts(search, pageCursor)
      if (requestId !== requestRef.current) return
      setAccounts(page.accounts); setNextCursor(page.nextCursor)
    } catch (loadError) {
      if (requestId !== requestRef.current) return
      setAccounts([]); setNextCursor(null)
      setError(loadError instanceof Error ? loadError.message : 'Unable to load administrator accounts.')
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [search])

  useEffect(() => {
    ++requestRef.current
    const timer = window.setTimeout(() => { void load() }, 300)
    return () => window.clearTimeout(timer)
  }, [load])

  async function saveCreate(event: FormEvent) {
    event.preventDefault(); setBusy('create'); setError(''); setMessage('')
    try {
      const uid = await createAdminAccount(fields)
      setCreating(false); setFields({ name: '', email: '', role: 'admin' })
      setMessage(`Admin account created with UID ${uid}. Send a password reset so the administrator can set a password.`); await load()
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Unable to create administrator account.') }
    finally { setBusy('') }
  }

  async function saveEdit(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    setBusy('edit'); setError(''); setMessage('')
    try {
      await updateAdminAccount(editing.uid, fields)
      setEditing(null); setMessage('Admin account updated.'); await load()
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Unable to update administrator account.') }
    finally { setBusy('') }
  }

  async function confirmStatus() {
    if (!pendingStatus) return
    setBusy('status'); setError(''); setMessage('')
    try {
      await setAdminAccountStatus(pendingStatus.uid, !pendingStatus.active)
      setPendingStatus(null); setMessage(`Admin account ${pendingStatus.active ? 'disabled' : 'enabled'}.`); await load()
    } catch (statusError) { setError(statusError instanceof Error ? statusError.message : 'Unable to change administrator status.') }
    finally { setBusy('') }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setBusy('delete'); setError(''); setMessage('')
    try {
      await requestAdminAccountDeletion(pendingDelete.uid)
      setPendingDelete(null); setMessage('Admin deletion scheduled. Sign-in is disabled and the account can be restored during the 10-day grace period.'); await load()
    } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete administrator account.') }
    finally { setBusy('') }
  }

  async function confirmCancelDeletion() {
    if (!pendingCancel) return
    setBusy('cancel-delete'); setError(''); setMessage('')
    try {
      await cancelAdminAccountDeletion(pendingCancel.uid)
      setPendingCancel(null); setMessage('Admin deletion canceled.'); await load()
    } catch (cancelError) { setError(cancelError instanceof Error ? cancelError.message : 'Unable to cancel administrator deletion.') }
    finally { setBusy('') }
  }

  async function confirmFinalizeDeletion() {
    if (!pendingFinalize) return
    setBusy('finalize-delete'); setError(''); setMessage('')
    try {
      await finalizeAdminAccountDeletion(pendingFinalize.uid)
      setPendingFinalize(null); setMessage('Admin account permanently deleted.'); await load()
    } catch (finalizeError) { setError(finalizeError instanceof Error ? finalizeError.message : 'Unable to finalize administrator deletion.') }
    finally { setBusy('') }
  }

  async function confirmReset() {
    if (!pendingReset) return
    setBusy('reset'); setError(''); setMessage('')
    try {
      await resetAdminPassword(pendingReset.uid)
      setPendingReset(null); setMessage('Password reset issued. Recovery instructions were sent to the administrator email.')
    } catch (resetError) { setError(resetError instanceof Error ? resetError.message : 'Unable to issue password reset.') }
    finally { setBusy('') }
  }

  return <div className="page">
    <header className="page-header"><div><p className="eyebrow">Administrator management</p><h2>Admin accounts</h2></div><div className="form-actions"><button className="button" disabled={loading} onClick={() => void load()}>Refresh</button><button className="button primary" onClick={() => { setCreating(true); setEditing(null); setFields({ name: '', email: '', role: 'admin' }) }}>Create admin</button></div></header>
    {message && <p className="form-message" data-testid="admin-success-msg" role="status">{message}</p>}
    {error && accounts.length > 0 && <p className="form-error" role="alert">{error}</p>}
    <section className="panel">
      <label>Search admin accounts<input data-testid="account-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or email" /></label>
      {loading ? (
        <div className="state-block"><p>Loading accounts...</p></div>
      ) : error && accounts.length === 0 ? (
        <ErrorState message={error} retry={() => void load()} />
      ) : accounts.length === 0 ? (
        <div className="state-block"><p>No accounts found.</p></div>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>
                {accounts.map((account) => (
                  <tr key={account.uid} data-testid={`admin-row-${account.email}`}>
                    <td>{account.name}</td>
                    <td>{account.email}</td>
                    <td>{account.role}</td>
                    <td><span className={`status-badge ${account.deletionDueAt ? 'status-warning' : account.active ? 'status-good' : 'status-warning'}`}>{account.deletionDueAt ? `deletion ${account.deletionStatus}` : account.active ? 'active' : 'disabled'}</span></td>
                    <td>{formatDate(account.createdAt)}</td>
                    <td className="table-actions">
                      {account.deletionDueAt ? <>
                        {account.deletionStatus === 'pending' && !account.deletionEligible && <button className="button" onClick={() => setPendingCancel(account)}>Cancel deletion</button>}
                        {account.deletionStatus === 'cancelling' ? <small>Cancellation in progress</small> : <button className="button" disabled={!account.deletionEligible} onClick={() => setPendingFinalize(account)}>{account.deletionStatus === 'finalizing' ? 'Retry finalization' : 'Finalize deletion'}</button>}
                        <small>Due {formatDate(account.deletionDueAt)}</small>
                      </> : <>
                        <button className="button" onClick={() => { setEditing(account); setCreating(false); setFields({ name: account.name, email: account.email, role: account.role }) }}>Edit</button>
                        <button className="button" onClick={() => setPendingStatus(account)}>{account.active ? 'Disable' : 'Enable'}</button>
                        <button className="button" data-testid="reset-password-btn" onClick={() => setPendingReset(account)}>Reset password</button>
                        <button className="button" onClick={() => setPendingDelete(account)}>Schedule deletion</button>
                      </>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {nextCursor && <button className="button" onClick={() => void load(nextCursor)}>Next page</button>}
        </>
      )}
    </section>
    {(creating || editing) && <section className="panel confirmation-dialog"><h3>{editing ? 'Edit admin account' : 'Create admin account'}</h3><form className="admin-form" onSubmit={(event) => void (editing ? saveEdit(event) : saveCreate(event))}><label>Name<input value={fields.name} onChange={(event) => setFields({ ...fields, name: event.target.value })} required /></label><label>Email<input type="email" value={fields.email} onChange={(event) => setFields({ ...fields, email: event.target.value })} required /></label><label>Role<select value={fields.role} onChange={(event) => setFields({ ...fields, role: event.target.value as 'admin' | 'superadmin' })}><option value="admin">Admin</option><option value="superadmin">Superadmin</option></select></label><div className="form-actions"><button className="button primary" disabled={busy !== ''}>{editing ? 'Save changes' : 'Create admin'}</button><button type="button" className="button" onClick={() => { setCreating(false); setEditing(null) }}>Cancel</button></div></form></section>}
    {(pendingStatus || pendingDelete || pendingCancel || pendingFinalize || pendingReset) && <div className="confirmation-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true"><h3>{pendingStatus ? `${pendingStatus.active ? 'Disable' : 'Enable'} admin account?` : pendingDelete ? 'Schedule admin deletion?' : pendingCancel ? 'Cancel admin deletion?' : pendingFinalize ? 'Permanently delete admin account?' : 'Send password reset email?'}</h3><p>{pendingStatus ? `This will ${pendingStatus.active ? 'prevent' : 'allow'} the administrator from signing in.` : pendingDelete ? `Disable sign-in for ${pendingDelete.email} now and schedule deletion after a 10-day grace period? You can cancel during that period.` : pendingCancel ? `Restore the administrator account for ${pendingCancel.email} to its previous status?` : pendingFinalize ? `Permanently delete ${pendingFinalize.email}? This cannot be undone.` : `Recovery instructions will be sent to ${pendingReset?.email}. No password will be displayed.`}</p><div className="form-actions"><button className="button primary" data-testid="admin-confirm-btn" disabled={busy !== ''} onClick={() => void (pendingStatus ? confirmStatus() : pendingDelete ? confirmDelete() : pendingCancel ? confirmCancelDeletion() : pendingFinalize ? confirmFinalizeDeletion() : confirmReset())}>Confirm</button><button className="button" data-testid="admin-cancel-btn" onClick={() => { setPendingStatus(null); setPendingDelete(null); setPendingCancel(null); setPendingFinalize(null); setPendingReset(null) }}>Cancel</button></div></section></div>}
  </div>
}

function Audit() {
  const [filter, setFilter] = useState('')
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const showDetails = user?.role === 'superadmin'

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setLogs(await fetchAuditLogs(filter)) }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Unable to load audit logs.') }
    finally { setLoading(false) }
  }, [filter])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  async function exportLogs() {
    try { await recordAuditExport(filter, logs.length); downloadCsv(logs, showDetails) }
    catch (exportError) { setError(exportError instanceof Error ? exportError.message : 'Unable to record the export.') }
  }

  return <div className="page"><header className="page-header"><div><p className="eyebrow">Auditability</p><h2>Audit log</h2></div><button className="button primary" disabled={!logs.length} onClick={() => void exportLogs()}>Export CSV</button></header><section className="panel"><label>Filter<input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Filter action or target" /></label>{loading ? <div className="state-block"><p>Loading audit logs...</p></div> : error ? <ErrorState message={error} retry={() => void load()} /> : logs.length === 0 ? <div className="state-block"><p>No audit activity is available.</p></div> : <AuditTable logs={logs} showDetails={showDetails} />}</section></div>
}

export function AdminPage({ section }: { section: Section }) {
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const showDetails = user?.role === 'superadmin'

  const loadDashboard = useCallback(async () => {
    try {
      setDashboard(await fetchAdminDashboard())
      setError('')
    }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Unable to load the dashboard.') }
  }, [])

  useEffect(() => {
    if (section !== 'overview' || !user) return
    const timer = window.setTimeout(() => { void loadDashboard() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadDashboard, section, user])

  if (section === 'accounts') return <Accounts />
  if (section === 'audit') return <Audit />
  if (error) return <div className="page"><ErrorState message={error} retry={() => void loadDashboard()} /></div>
  if (!dashboard) return <div className="page"><section className="panel state-block"><p>Loading dashboard...</p></section></div>
  return <Overview dashboard={dashboard} showDetails={showDetails} />
}
