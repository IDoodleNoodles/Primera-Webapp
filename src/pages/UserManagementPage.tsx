import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  fetchUserAccounts,
  resetUserPassword,
  updateUserAccount,
} from '../services/portalService'
import type { UserAccountCursor } from '../services/portalService'
import type { UserAccount } from '../types'

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? 'Not available' : date.toLocaleString()
}

function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <section className="panel state-block state-error"><p>{message}</p><button className="button primary" onClick={retry}>Retry</button></section>
}

export function UserManagementPage() {
  const [accounts, setAccounts] = useState<UserAccount[]>([])
  const [nextCursor, setNextCursor] = useState<UserAccountCursor | null>(null)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<UserAccount | null>(null)
  const [fields, setFields] = useState({ name: '', username: '' })
  const [pendingReset, setPendingReset] = useState<UserAccount | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const requestRef = useRef(0)

  const load = useCallback(async (pageCursor: UserAccountCursor | null = null) => {
    const requestId = ++requestRef.current
    setLoading(true)
    setError('')
    try {
      const page = await fetchUserAccounts(search, pageCursor)
      if (requestId !== requestRef.current) return
      setAccounts(page.accounts)
      setNextCursor(page.nextCursor)
    } catch (loadError) {
      if (requestId !== requestRef.current) return
      setAccounts([])
      setNextCursor(null)
      setError(loadError instanceof Error ? loadError.message : 'Unable to load user accounts.')
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [search])

  useEffect(() => {
    ++requestRef.current
    const timer = window.setTimeout(() => { void load() }, 300)
    return () => window.clearTimeout(timer)
  }, [load])

  async function saveEdit(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    setBusy('edit'); setError(''); setMessage('')
    try {
      await updateUserAccount(editing.uid, fields)
      setEditing(null); setMessage('User account updated.'); await load()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to update user account.')
    } finally { setBusy('') }
  }

  async function confirmReset() {
    if (!pendingReset) return
    setBusy('reset'); setError(''); setMessage('')
    try {
      await resetUserPassword(pendingReset.uid)
      setPendingReset(null); setMessage('Password reset issued. Recovery instructions were sent to the user email.')
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Unable to issue password reset.')
    } finally { setBusy('') }
  }

  return <div className="page">
    <header className="page-header"><div><p className="eyebrow">User management</p><h2>User accounts</h2><p>Only account-summary details are shown; patient and clinical records are not accessible here. Status changes and account deletion require a trusted backend and are unavailable in this deployment.</p></div></header>
    {message && <p className="form-message" role="status">{message}</p>}
    {error && accounts.length > 0 && <p className="form-error" role="alert">{error}</p>}
    <section className="panel">
      <label>Search user accounts<input data-testid="user-account-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, username, or email" /></label>
      {loading ? <div className="state-block"><p>Loading accounts...</p></div>
        : error && accounts.length === 0 ? <ErrorState message={error} retry={() => void load()} />
          : accounts.length === 0 ? <div className="state-block"><p>No accounts found.</p></div>
            : <>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Status</th><th>Created</th><th>Last active</th><th>Actions</th></tr></thead>
                  <tbody>{accounts.map((account) => <tr key={account.uid} data-testid={`user-row-${account.email}`}>
                    <td>{account.name}</td><td>{account.username || '-'}</td><td>{account.email}</td>
                    <td><span className={`status-badge ${account.status === 'active' ? 'status-good' : 'status-warning'}`}>{account.status}</span></td>
                    <td>{formatDate(account.createdAt)}</td><td>{formatDate(account.lastActive)}</td>
                    <td className="table-actions"><button className="button" onClick={() => { setEditing(account); setFields({ name: account.name, username: account.username }) }}>Edit</button><button className="button" data-testid="user-reset-password-btn" onClick={() => setPendingReset(account)}>Reset password</button></td>
                  </tr>)}</tbody>
                </table>
              </div>
              {nextCursor && <button className="button" onClick={() => void load(nextCursor)}>Next page</button>}
            </>}
    </section>
    {editing && <section className="panel confirmation-dialog"><h3>Edit user account</h3><form className="admin-form" onSubmit={(event) => void saveEdit(event)}>
      <label>Name<input value={fields.name} onChange={(event) => setFields({ ...fields, name: event.target.value })} required /></label>
      <label>Username<input value={fields.username} onChange={(event) => setFields({ ...fields, username: event.target.value })} /></label>
      <p>Email and clinical profile fields are read-only in user management.</p>
      <div className="form-actions"><button className="button primary" disabled={busy !== ''}>Save changes</button><button type="button" className="button" onClick={() => setEditing(null)}>Cancel</button></div>
    </form></section>}
    {pendingReset && <div className="confirmation-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true">
      <h3>Send password reset email?</h3>
      <p>Recovery instructions will be sent to {pendingReset.email}. No password will be displayed.</p>
      <div className="form-actions"><button className="button primary" data-testid="user-confirm-btn" disabled={busy !== ''} onClick={() => void confirmReset()}>Confirm</button>
        <button className="button" data-testid="user-cancel-btn" onClick={() => setPendingReset(null)}>Cancel</button></div>
    </section></div>}
  </div>
}
