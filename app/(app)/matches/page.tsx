'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { MatchCard } from './MatchCard'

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

export default function MatchesPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('')
  const [following, setFollowing] = useState<FollowRow[]>([])
  const [followers, setFollowers] = useState<FollowRow[]>([])
  const [matches, setMatches] = useState<any[]>([])

  useEffect(() => {
    async function hydrate() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return
      setUserId(user.id)

      const [followingRes, followersRes, matchesRes] = await Promise.all([
        supabase.from('follows').select('*').eq('user_id', user.id),
        supabase.from('follows').select('*').eq('following_user_id', user.id),
        supabase.from('matches').select('*').or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`).eq('status', 'matched'),
      ])
      const { data: subscriptionRes } = await supabase
        .from('subscriptions')
        .select('status')
        .eq('user_id', user.id)
        .single()
      const canViewPhotos = ['active', 'trialing'].includes(subscriptionRes?.status ?? '')

      async function enrich(rows: any[], direction: 'following' | 'followers') {
        return Promise.all(rows.map(async (row) => {
          const otherId = direction === 'following' ? row.following_user_id : row.user_id
          const { data: profile } = await supabase
            .from('profiles')
            .select('first_name, last_name, current_country, country_of_origin, city, profession')
            .eq('user_id', otherId)
            .single()
          return { ...row, profile }
        }))
      }

      async function enrichMatches(rows: any[]) {
        return Promise.all(rows.map(async (row) => {
          const otherId = row.user_a_id === user.id ? row.user_b_id : row.user_a_id
          const [profileRes, messageRes] = await Promise.all([
            supabase
              .from('profiles')
              .select('first_name, last_name, date_of_birth, country_of_origin, city, profession, avatar_url, verification_status')
              .eq('user_id', otherId)
              .single(),
            supabase
              .from('messages')
              .select('content, image_url, sent_at, sender_id')
              .eq('match_id', row.id)
              .order('sent_at', { ascending: false })
              .limit(1)
              .single(),
          ])
          return {
            match: row,
            profile: profileRes.data ? { ...profileRes.data, avatar_url: canViewPhotos ? profileRes.data.avatar_url : null } : null,
            lastMsg: messageRes.data,
            unread: 0,
          }
        }))
      }

      setFollowing(await enrich(followingRes.data ?? [], 'following'))
      setFollowers(await enrich(followersRes.data ?? [], 'followers'))
      setMatches(await enrichMatches(matchesRes.data ?? []))
      setLoading(false)
    }

    void hydrate()
  }, [supabase])

  async function followBack(row: FollowRow) {
    if (!userId) return

    await supabase.from('follows').upsert({
      user_id: userId,
      following_user_id: row.user_id,
    })

    await supabase.from('matches').upsert({
      user_a_id: userId < row.user_id ? userId : row.user_id,
      user_b_id: userId < row.user_id ? row.user_id : userId,
      status: 'matched',
    })

    window.location.reload()
  }

  async function unfollow(row: FollowRow) {
    if (!userId) return

    const otherId = row.following_user_id === userId ? row.user_id : row.following_user_id

    await supabase
      .from('follows')
      .delete()
      .eq('user_id', userId)
      .eq('following_user_id', otherId)

    window.location.reload()
  }

  async function openChat(otherUserId: string) {
    const existing = matches.find((entry) => {
      const matchOtherId = entry.match.user_a_id === userId ? entry.match.user_b_id : entry.match.user_a_id
      return matchOtherId === otherUserId
    })

    if (existing?.match?.id) {
      window.location.href = `/messages/${existing.match.id}`
      return
    }

    const res = await fetch('/api/messages/open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otherUserId }),
    })
    const payload = await res.json()

    if (!res.ok || !payload.matchId) {
      alert(payload.error || 'Unable to open chat right now.')
      return
    }

    window.location.href = `/messages/${payload.matchId}`
  }

  if (loading) {
    return <div style={{ padding: '1.5rem' }}>Loading connections...</div>
  }

  const followerRequests = followers.filter(
    (row) => !following.some((followed) => followed.following_user_id === row.user_id)
  )

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.25rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <p className="section-label">Connections</p>
        <h2 className="section-title">Followers, following, and chats</h2>
      </div>

      <div style={{ display: 'grid', gap: '1rem' }}>
        <section className="card">
          <p className="section-label">Users waiting for follow back</p>
          <div style={{ marginTop: '0.9rem', display: 'grid', gap: '0.75rem' }}>
            {followerRequests.length === 0 && <p style={{ color: 'var(--text2)' }}>No follow requests waiting.</p>}
            {followerRequests.map((row) => (
              <div key={`${row.user_id}-${row.following_user_id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                <div>
                  <strong>{row.profile?.first_name} {row.profile?.last_name}</strong>
                  <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>
                    Lives in {row.profile?.current_country} · Origin {row.profile?.country_of_origin}
                  </p>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => void followBack(row)}>Follow back</button>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <p className="section-label">Following</p>
          <div style={{ marginTop: '0.9rem', display: 'grid', gap: '0.75rem' }}>
            {following.length === 0 && <p style={{ color: 'var(--text2)' }}>You are not following anyone yet.</p>}
            {following.map((row) => (
              <div key={`${row.user_id}-${row.following_user_id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
                <div>
                  <strong>{row.profile?.first_name} {row.profile?.last_name}</strong>
                  <p style={{ color: 'var(--text2)', marginTop: '0.25rem' }}>
                    {row.profile?.city}, {row.profile?.current_country}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button className="btn btn-primary btn-sm" onClick={() => void openChat(row.following_user_id)}>Chat</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => void unfollow(row)}>Unfollow</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', alignItems: 'center' }}>
            <p className="section-label">Direct messages</p>
            <Link href="/messages" className="btn btn-ghost btn-sm">Go to inbox</Link>
          </div>
          {matches.length === 0 ? (
            <div className="card">
              <p style={{ color: 'var(--text2)' }}>Follow someone or open a follower chat to start the conversation.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.85rem' }}>
              {matches.map(({ match, profile, lastMsg, unread }) => profile ? (
                <MatchCard key={match.id} matchId={match.id} profile={profile} lastMsg={lastMsg ?? null} unread={unread} />
              ) : null)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
