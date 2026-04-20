'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'

type AdminAction = 'approve' | 'suspend' | 'restore' | 'delete'

export function AdminPanel({ users }: { users: any[] }) {
  const [busyId, setBusyId] = useState<string | null>(null)

  async function updateUser(userId: string, action: AdminAction) {
    setBusyId(userId)
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, action }),
    })
    const payload = await res.json()
    setBusyId(null)
    if (!res.ok) {
      toast.error(payload.error ?? 'Admin action failed')
      return
    }
    toast.success(`User ${action} action completed`)
    window.location.reload()
  }

  return (
    <div className="card">
      <p className="section-label">Manage users</p>
      <div style={{ marginTop: '1rem', display: 'grid', gap: '0.85rem' }}>
        {users.map((user) => {
          const pendingApproval = !user.is_visible
          const suspended = user.account_status === 'suspended'

          return (
            <div key={user.user_id} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
              <div>
                <strong>{user.first_name} {user.last_name}</strong>
                <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>
                  {user.role} · {user.account_status} · {user.current_country}
                </p>
                <p style={{ color: 'var(--text3)', marginTop: '0.2rem', fontSize: '0.78rem' }}>
                  Membership: {pendingApproval ? 'pending admin approval' : 'approved'} · ID: {user.verification_status}
                </p>
                {user.email && (
                  <p style={{ color: 'var(--text3)', marginTop: '0.2rem', fontSize: '0.78rem' }}>
                    {user.email} · Origin {user.country_of_origin}
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {pendingApproval && (
                  <button className="btn btn-primary btn-sm" disabled={busyId === user.user_id} onClick={() => void updateUser(user.user_id, 'approve')}>
                    Approve membership
                  </button>
                )}
                <button className="btn btn-ghost btn-sm" disabled={busyId === user.user_id} onClick={() => void updateUser(user.user_id, suspended ? 'restore' : 'suspend')}>
                  {suspended ? 'Restore' : 'Suspend'}
                </button>
                <button className="btn btn-danger btn-sm" disabled={busyId === user.user_id} onClick={() => void updateUser(user.user_id, 'delete')}>
                  Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
