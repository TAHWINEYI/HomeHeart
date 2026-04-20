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

export default function FollowingPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('')
  const [following, setFollowing] = useState<FollowRow[]>([])
  const [followerIds, setFollowerIds] = useState<Set<string>>(new Set())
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

      const [followingRes, followersRes, matchesRes] = await Promise.all([
        supabase.from('follows').select('*').eq('user_id', user.id),
        supabase.from('follows').select('user_id').eq('following_user_id', user.id),
        supabase.from('matches').select('id, user_a_id, user_b_id').or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`).eq('status', 'matched'),
      ])

      const enrichedFollowing = await Promise.all((followingRes.data ?? []).map(async (row: any) => {
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name, current_country, country_of_origin, city, profession')
          .eq('user_id', row.following_user_id)
          .single()
        return { ...row, profile }
      }))

      setFollowing(enrichedFollowing)
      setFollowerIds(new Set((followersRes.data ?? []).map((row: any) => row.user_id)))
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

  async function unfollow(row: FollowRow) {
    if (!userId) return

    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('user_id', userId)
      .eq('following_user_id', row.following_user_id)
    if (error) {
      toast.error(error.message || 'Unable to unfollow right now.')
      return
    }

    setFollowing((prev) => prev.filter((item) => item.following_user_id !== row.following_user_id))
    toast.success('User unfollowed.')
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

  const filteredFollowing = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return following
    return following.filter((row) => {
      const haystack = [
        row.profile?.first_name,
        row.profile?.last_name,
        row.profile?.current_country,
        row.profile?.country_of_origin,
        row.profile?.city,
      ].join(' ').toLowerCase()
      return haystack.includes(query)
    })
  }, [following, search])

  const totalPages = Math.max(1, Math.ceil(filteredFollowing.length / pageSize))
  const currentFollowing = filteredFollowing.slice((page - 1) * pageSize, page * pageSize)

  if (loading) {
    return <div style={{ padding: '1.5rem' }}>Loading following...</div>
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <p className="section-label">Following</p>
          <h2 className="section-title">People you follow</h2>
        </div>
        <Link href="/followers" className="btn btn-ghost btn-sm">See followers</Link>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <input
          className="input"
          placeholder="Search following by name, origin, city, or country"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </div>

      {filteredFollowing.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--text2)' }}>You are not following anyone yet.</p>
        </div>
      ) : (
        <div className="card">
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            {currentFollowing.map((row) => (
              <div key={`${row.user_id}-${row.following_user_id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                <div>
                  <strong>{row.profile?.first_name} {row.profile?.last_name}</strong>
                  <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>
                    {row.profile?.profession} · {row.profile?.city}, {row.profile?.current_country}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => void openChat(row.following_user_id)}>Chat</button>
                  <span className="tag">{followerIds.has(row.following_user_id) ? 'mutual follow' : 'following'}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => void unfollow(row)}>Unfollow</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {filteredFollowing.length > pageSize && (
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
