'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface FollowRow {
  user_id: string
  following_user_id: string
  profile?: {
    first_name: string
    last_name: string
    current_country: string
    country_of_origin: string
    city: string
    profession: string
  } | null
}

export default function FollowersPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('')
  const [followers, setFollowers] = useState<FollowRow[]>([])
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set())
  const [matchIds, setMatchIds] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    async function hydrate() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return
      setUserId(user.id)

      const [followersRes, followingRes, matchesRes] = await Promise.all([
        supabase.from('follows').select('*').eq('following_user_id', user.id),
        supabase.from('follows').select('following_user_id').eq('user_id', user.id),
        supabase.from('matches').select('id, user_a_id, user_b_id').or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`).eq('status', 'matched'),
      ])

      const enrichedFollowers = await Promise.all((followersRes.data ?? []).map(async (row: any) => {
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name, current_country, country_of_origin, city, profession')
          .eq('user_id', row.user_id)
          .single()
        return { ...row, profile }
      }))

      setFollowers(enrichedFollowers)
      setFollowingIds(new Set((followingRes.data ?? []).map((row: any) => row.following_user_id)))
      setMatchIds(
        Object.fromEntries(
          (matchesRes.data ?? []).map((row: any) => [
            row.user_a_id === user.id ? row.user_b_id : row.user_a_id,
            row.id,
          ])
        )
      )
      setLoading(false)
    }

    void hydrate()
  }, [supabase])

  async function followBack(row: FollowRow) {
    if (!userId) return

    const { error: followError } = await supabase.from('follows').upsert({
      user_id: userId,
      following_user_id: row.user_id,
    })
    if (followError) {
      toast.error(followError.message || 'Unable to follow back right now.')
      return
    }

    const { data: matchRow, error: matchError } = await supabase.from('matches').upsert({
      user_a_id: userId < row.user_id ? userId : row.user_id,
      user_b_id: userId < row.user_id ? row.user_id : userId,
      status: 'matched',
    }).select('id').single()
    if (matchError) {
      toast.error(matchError.message || 'Followed back, but chat could not be opened yet.')
    }

    setFollowingIds((prev) => new Set(prev).add(row.user_id))
    if (matchRow?.id) {
      setMatchIds((prev) => ({ ...prev, [row.user_id]: matchRow.id }))
    }
    toast.success('Followed back. Direct messaging is now open.')
  }

  async function openChat(otherUserId: string) {
    const existingMatchId = matchIds[otherUserId]
    if (existingMatchId) {
      window.location.href = `/messages/${existingMatchId}`
      return
    }

    const res = await fetch('/api/messages/open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otherUserId }),
    })
    const payload = await res.json()

    if (!res.ok || !payload.matchId) {
      toast.error(payload.error || 'Unable to open chat right now.')
      return
    }

    setMatchIds((prev) => ({ ...prev, [otherUserId]: payload.matchId }))
    window.location.href = `/messages/${payload.matchId}`
  }

  const filteredFollowers = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return followers
    return followers.filter((row) => {
      const haystack = [
        row.profile?.first_name,
        row.profile?.last_name,
        row.profile?.current_country,
        row.profile?.country_of_origin,
        row.profile?.city,
      ].join(' ').toLowerCase()
      return haystack.includes(query)
    })
  }, [followers, search])

  const totalPages = Math.max(1, Math.ceil(filteredFollowers.length / pageSize))
  const currentFollowers = filteredFollowers.slice((page - 1) * pageSize, page * pageSize)
  const pendingFollowers = currentFollowers.filter((row) => !followingIds.has(row.user_id))

  if (loading) {
    return <div style={{ padding: '1.5rem' }}>Loading followers...</div>
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <p className="section-label">Followers</p>
          <h2 className="section-title">People following you</h2>
        </div>
        <Link href="/following" className="btn btn-ghost btn-sm">See following</Link>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <input
          className="input"
          placeholder="Search followers by name, origin, city, or country"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </div>

      {filteredFollowers.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--text2)' }}>No followers yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {pendingFollowers.length > 0 && (
            <section className="card">
              <p className="section-label">Waiting for follow back</p>
              <div style={{ marginTop: '1rem', display: 'grid', gap: '0.85rem' }}>
                {pendingFollowers.map((row) => (
                  <div key={`${row.user_id}-${row.following_user_id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                    <div>
                      <strong>{row.profile?.first_name} {row.profile?.last_name}</strong>
                      <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>
                        {row.profile?.city}, {row.profile?.current_country} · Origin {row.profile?.country_of_origin}
                      </p>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => void followBack(row)}>Follow back</button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="card">
            <p className="section-label">All followers</p>
            <div style={{ marginTop: '1rem', display: 'grid', gap: '0.85rem' }}>
              {currentFollowers.map((row) => (
                <div key={`${row.user_id}-${row.following_user_id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                  <div>
                    <strong>{row.profile?.first_name} {row.profile?.last_name}</strong>
                    <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>
                      {row.profile?.profession} · {row.profile?.current_country}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => void openChat(row.user_id)}>Chat</button>
                    <span className="tag">{followingIds.has(row.user_id) ? 'mutual follow' : 'follows you'}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {filteredFollowers.length > pageSize && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
          <span style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>Page {page} of {totalPages}</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page <= 1}>
              Previous
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))} disabled={page >= totalPages}>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
