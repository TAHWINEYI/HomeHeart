import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminPanel } from '../AdminPanel'

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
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

  const resolvedSearchParams = await searchParams
  const query = (resolvedSearchParams.q ?? '').trim().toLowerCase()
  const currentPage = Math.max(1, Number(resolvedSearchParams.page ?? '1') || 1)
  const perPage = 12

  const [profilesRes, authUsersRes] = await Promise.all([
    admin
      .from('profiles')
      .select('user_id, first_name, last_name, current_country, country_of_origin, role, account_status, is_visible, verification_status')
      .order('created_at', { ascending: false }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ])

  const emailMap = new Map((authUsersRes.data?.users ?? []).map((authUser: any) => [authUser.id, authUser.email ?? '']))

  const mergedUsers = (profilesRes.data ?? []).map((profile: any) => ({
    ...profile,
    email: emailMap.get(profile.user_id) ?? '',
  }))

  const filteredUsers = mergedUsers.filter((profile: any) => {
    if (!query) return true
    const haystack = [
      `${profile.first_name} ${profile.last_name}`,
      profile.email,
      profile.country_of_origin,
      profile.current_country,
    ].join(' ').toLowerCase()
    return haystack.includes(query)
  })

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / perPage))
  const pagedUsers = filteredUsers.slice((currentPage - 1) * perPage, currentPage * perPage)

  return (
    <div style={{ padding: '1.25rem', display: 'grid', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <p className="section-label">Admin</p>
          <h2 className="section-title">Users</h2>
        </div>
        <Link href="/admin" className="btn btn-ghost btn-sm">Back to dashboard</Link>
      </div>

      <form method="get" className="card" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.75rem', alignItems: 'center' }}>
        <input
          className="input"
          type="text"
          name="q"
          defaultValue={resolvedSearchParams.q ?? ''}
          placeholder="Search by name, email, origin, or residence"
        />
        <button className="btn btn-primary btn-sm" type="submit">Search</button>
      </form>

      <div className="card">
        <p className="section-label">User directory</p>
        <div style={{ marginTop: '1rem', display: 'grid', gap: '0.85rem' }}>
          <AdminPanel users={pagedUsers} />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: 'var(--text2)' }}>Page {currentPage} of {totalPages}</span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link
            href={`/admin/users?q=${encodeURIComponent(resolvedSearchParams.q ?? '')}&page=${Math.max(1, currentPage - 1)}`}
            className="btn btn-ghost btn-sm"
            aria-disabled={currentPage <= 1}
          >
            Previous
          </Link>
          <Link
            href={`/admin/users?q=${encodeURIComponent(resolvedSearchParams.q ?? '')}&page=${Math.min(totalPages, currentPage + 1)}`}
            className="btn btn-ghost btn-sm"
            aria-disabled={currentPage >= totalPages}
          >
            Next
          </Link>
        </div>
      </div>
    </div>
  )
}
