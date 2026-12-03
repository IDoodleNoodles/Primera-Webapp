import { useCallback, useEffect, useState } from 'react'
import { fetchDeletionRequests, finalizeUserAccountDeletion } from '../services/portalService'
import type { AccountDeletionRequest } from '../types'

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? 'Not available' : date.toLocaleString()
}

export function DeletionQueuePage() {
  const [requests, setRequests] = useState<AccountDeletionRequest[]>([])
  const [selected, setSelected] = useState<AccountDeletionRequest | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setRequests(await fetchDeletionRequests('user')) }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Unable to load deletion requests.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  async function finalize() {
    if (!selected) return
    setBusy(true); setError(''); setMessage('')
    try {
      await finalizeUserAccountDeletion(selected.uid)
      setSelected(null); setMessage('User account and associated data permanently deleted.'); await load()
    } catch (finalizeError) {
      setError(finalizeError instanceof Error ? finalizeError.message : 'Unable to finalize user deletion.')
    } finally { setBusy(false) }
  }

  return <div className="page">
    <header className="page-header"><div><p className="eyebrow">Superadmin review</p><h2>Pending user deletions</h2><p>Superadmins can finalize a request after its 10-day grace period. User profiles and clinical records are never displayed here.</p></div><button className="button" disabled={loading} onClick={() => void load()}>Refresh</button></header>
    {message && <p className="form-message" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="panel">
      {loading ? <div className="state-block"><p>Loading deletion requests...</p></div>
        : error && requests.length === 0 ? <section className="state-block state-error"><button className="button primary" onClick={() => void load()}>Retry</button></section>
          : requests.length === 0 ? <div className="state-block"><p>No pending user deletion requests.</p></div>
            : <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Requested</th><th>Eligible after</th><th>Action</th></tr></thead>
              <tbody>{requests.map((request) => {
                return <tr key={request.uid} data-testid={`deletion-row-${request.uid}`}>
                  <td>{request.name}</td><td>{request.email}</td><td>{formatDate(request.requestedAt)}</td><td>{formatDate(request.deleteAfter)}</td>
                  <td>{request.status === 'cancelling' ? <span>Cancellation in progress</span> : <button className="button" disabled={!request.eligible} onClick={() => setSelected(request)}>{request.eligible ? request.status === 'finalizing' ? 'Retry finalization' : 'Finalize deletion' : 'Not yet eligible'}</button>}</td>
                </tr>
              })}</tbody>
            </table></div>}
    </section>
    {selected && <div className="confirmation-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true">
      <h3>Permanently delete user account?</h3>
      <p>This permanently deletes the account, its associated data, and the linked authentication identity. This cannot be undone.</p>
      <div className="form-actions"><button className="button primary" disabled={busy} onClick={() => void finalize()}>Confirm permanent deletion</button>
        <button className="button" disabled={busy} onClick={() => setSelected(null)}>Cancel</button></div>
    </section></div>}
  </div>
}
