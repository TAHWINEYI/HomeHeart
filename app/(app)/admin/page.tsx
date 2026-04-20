import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminPanel } from './AdminPanel'

export default async function AdminPage() {
  const supabase = await createServerSupabaseClient()
  const admin = createAdminClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: me } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', user!.id)
    .single()

  if (me?.role !== 'admin') {
    redirect('/discover')
  }

  const [usersRes, subscriptionsRes, matchesRes, messagesRes] = await Promise.all([
    admin
      .from('profiles')
      .select('user_id, first_name, last_name, current_country, role, account_status, is_visible, verification_status')
      .order('created_at', { ascending: false }),
    admin.from('subscriptions').select('plan, status'),
    admin.from('matches').select('*', { count: 'exact', head: true }),
    admin.from('messages').select('*', { count: 'exact', head: true }),
  ])

  const approvedUsers = (usersRes.data ?? []).filter((user: any) => user.is_visible)
  const pendingApprovals = (usersRes.data ?? []).filter((user: any) => !user.is_visible)
  const activeSubscriptions = (subscriptionsRes.data ?? []).filter((item: any) => item.status === 'active').length
  const weeklyPlans = (subscriptionsRes.data ?? []).filter((item: any) => item.plan === 'weekday_monthly').length
  const monthlyPlans = (subscriptionsRes.data ?? []).filter((item: any) => item.plan === 'weekend_monthly').length
  const estimatedRevenue = weeklyPlans * 10 + monthlyPlans * 35

  return (
    <div style={{ padding: '1.25rem', display: 'grid', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <p className="section-label">Admin</p>
          <h2 className="section-title">Management dashboard</h2>
        </div>
        <Link href="/admin/users" className="btn btn-primary btn-sm">Users</Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '0.85rem' }}>
        <div className="card"><p className="section-label">Approved users</p><strong style={{ fontSize: '1.5rem' }}>{approvedUsers.length}</strong></div>
        <div className="card"><p className="section-label">Waiting approval</p><strong style={{ fontSize: '1.5rem' }}>{pendingApprovals.length}</strong></div>
        <div className="card"><p className="section-label">Active subscriptions</p><strong style={{ fontSize: '1.5rem' }}>{activeSubscriptions}</strong></div>
        <div className="card"><p className="section-label">Matches created</p><strong style={{ fontSize: '1.5rem' }}>{matchesRes.count ?? 0}</strong></div>
        <div className="card"><p className="section-label">Messages sent</p><strong style={{ fontSize: '1.5rem' }}>{messagesRes.count ?? 0}</strong></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="card">
          <p className="section-label">Revenue snapshot</p>
          <p style={{ marginTop: '0.75rem', color: 'var(--text2)' }}>Estimated monthly revenue: ${estimatedRevenue}</p>
          <p style={{ marginTop: '0.35rem', color: 'var(--text2)' }}>Weekly plans: {weeklyPlans}</p>
          <p style={{ marginTop: '0.35rem', color: 'var(--text2)' }}>Monthly plans: {monthlyPlans}</p>
        </div>
        <div className="card">
          <p className="section-label">Queue overview</p>
          <p style={{ marginTop: '0.75rem', color: 'var(--text2)' }}>
            Pending members stay here until approved by admin or automatically approved by subscription.
          </p>
        </div>
      </div>

      <AdminPanel users={pendingApprovals} />
    </div>
  )
}
