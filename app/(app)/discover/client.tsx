'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { AFRICAN_COUNTRIES, getInitials } from '@/lib/utils'
import toast from 'react-hot-toast'
import ProfileModal from '@/components/profile/ProfileModal'
import { useRouter } from 'next/navigation'

interface Profile {
  id: string
  user_id: string
  first_name: string
  last_name: string
  gender: string
  country_of_origin: string
  current_country: string
  city: string
  profession: string
  bio: string | null
  avatar_url: string | null
  age: number
  membership_approved: boolean
  mutual_count: number
  compatibility_score: number
  score_reasons: string[]
}

interface Props {
  initialProfiles: Profile[]
  myProfile: { first_name: string; verification_status: string } | null
  userId: string
  currentPage: number
  hasNext: boolean
}

type FollowState = 'none' | 'following' | 'follow_back' | 'mutual'

export default function DiscoverClient({ initialProfiles, myProfile, userId, currentPage, hasNext }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null)
  const [filterOrigin, setFilterOrigin] = useState('')
  const [filterCity, setFilterCity] = useState('')
  const [filterAgeMin, setFilterAgeMin] = useState(23)
  const [followStates, setFollowStates] = useState<Record<string, FollowState>>({})
  const [matchIds, setMatchIds] = useState<Record<string, string>>({})
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function hydrateRelations() {
      const [followsRes, matchesRes, blocksRes] = await Promise.all([
        supabase
          .from('follows')
          .select('user_id, following_user_id')
          .or(`user_id.eq.${userId},following_user_id.eq.${userId}`),
        supabase
          .from('matches')
          .select('id, user_a_id, user_b_id, status')
          .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`),
        supabase
          .from('blocked_users')
          .select('user_id, blocked_user_id')
          .or(`user_id.eq.${userId},blocked_user_id.eq.${userId}`),
      ])

      const outgoing = new Set<string>()
      const incoming = new Set<string>()
      const nextStates: Record<string, FollowState> = {}

      for (const row of followsRes.data ?? []) {
        if (row.user_id === userId) outgoing.add(row.following_user_id)
        if (row.following_user_id === userId) incoming.add(row.user_id)
      }

      const everyone = new Set([...outgoing, ...incoming])
      for (const otherId of everyone) {
        const iFollow = outgoing.has(otherId)
        const followsMe = incoming.has(otherId)
        nextStates[otherId] = iFollow && followsMe ? 'mutual' : iFollow ? 'following' : 'follow_back'
      }

      for (const match of matchesRes.data ?? []) {
        const otherId = match.user_a_id === userId ? match.user_b_id : match.user_a_id
        nextStates[otherId] = 'mutual'
      }

      setFollowStates(nextStates)
      setMatchIds(
        Object.fromEntries(
          (matchesRes.data ?? []).map((match: any) => [
            match.user_a_id === userId ? match.user_b_id : match.user_a_id,
            match.id,
          ])
        )
      )
      setBlockedIds(
        new Set(
          (blocksRes.data ?? []).map((row: any) => (row.user_id === userId ? row.blocked_user_id : row.user_id))
        )
      )
    }

    void hydrateRelations()
  }, [supabase, userId])

  const profiles = useMemo(() => {
    return initialProfiles.filter((profile) => {
      if (blockedIds.has(profile.user_id)) return false
      const followState = followStates[profile.user_id] ?? 'none'
      if (followState === 'following' || followState === 'mutual') return false
      if (filterOrigin && profile.country_of_origin !== filterOrigin) return false
      if (filterCity && !`${profile.city} ${profile.current_country}`.toLowerCase().includes(filterCity.toLowerCase())) return false
      if (profile.age < filterAgeMin) return false
      return true
    })
  }, [blockedIds, filterAgeMin, filterCity, filterOrigin, followStates, initialProfiles])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
  }

  async function openOrCreateChat(otherUserId: string) {
    const existing = matchIds[otherUserId]
    if (existing) {
      router.push(`/messages/${existing}`)
      return existing
    }

    const res = await fetch('/api/messages/open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otherUserId }),
    })

    const payload = await res.json()

    if (!res.ok || !payload.matchId) {
      toast.error(payload.error || 'Unable to open chat right now.')
      return null
    }

    setMatchIds((prev) => ({ ...prev, [otherUserId]: payload.matchId }))
    router.push(`/messages/${payload.matchId}`)
    return payload.matchId as string
  }

  async function ensureConversationThread(profile: Profile) {
    return openOrCreateChat(profile.user_id)
  }

  async function followProfile(profile: Profile) {
    const { error } = await supabase.from('follows').upsert({
      user_id: userId,
      following_user_id: profile.user_id,
    })
    if (error) return toast.error('Failed to follow user')

    await ensureConversationThread(profile)

    const { data: reverseFollow } = await supabase
      .from('follows')
      .select('id')
      .eq('user_id', profile.user_id)
      .eq('following_user_id', userId)
      .maybeSingle()

    if (reverseFollow) {
      setFollowStates((prev) => ({ ...prev, [profile.user_id]: 'mutual' }))
      toast.success(`You and ${profile.first_name} now follow each other. Chat is open.`)
      return
    }

    setFollowStates((prev) => ({ ...prev, [profile.user_id]: 'following' }))
    toast.success(`You are now following ${profile.first_name}. You can send one message right away.`)
  }

  async function unfollowProfile(profile: Profile) {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('user_id', userId)
      .eq('following_user_id', profile.user_id)

    if (error) return toast.error('Unable to unfollow right now')

    const { data: reverseFollow } = await supabase
      .from('follows')
      .select('id')
      .eq('user_id', profile.user_id)
      .eq('following_user_id', userId)
      .maybeSingle()

    if (!reverseFollow) {
      await supabase
        .from('matches')
        .update({ status: 'unmatched' })
        .or(
          `and(user_a_id.eq.${userId},user_b_id.eq.${profile.user_id}),and(user_a_id.eq.${profile.user_id},user_b_id.eq.${userId})`
        )
    }

    setFollowStates((prev) => ({
      ...prev,
      [profile.user_id]: reverseFollow ? 'follow_back' : 'none',
    }))
    toast.success(`You unfollowed ${profile.first_name}`)
  }

  async function blockProfile(profile: Profile) {
    const { error } = await supabase.from('blocked_users').upsert({
      user_id: userId,
      blocked_user_id: profile.user_id,
    })
    if (error) return toast.error('Unable to block user right now')
    await Promise.all([
      supabase
        .from('follows')
        .delete()
        .or(`and(user_id.eq.${userId},following_user_id.eq.${profile.user_id}),and(user_id.eq.${profile.user_id},following_user_id.eq.${userId})`),
      supabase
        .from('matches')
        .update({ status: 'unmatched' })
        .or(`and(user_a_id.eq.${userId},user_b_id.eq.${profile.user_id}),and(user_a_id.eq.${profile.user_id},user_b_id.eq.${userId})`),
    ])
    setBlockedIds((prev) => new Set(prev).add(profile.user_id))
    setSelectedProfile(null)
    toast.success(`${profile.first_name} has been blocked`)
  }

  function openChat(profile: Profile) {
    void openOrCreateChat(profile.user_id)
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.25rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <p className="section-label">{greeting()}{myProfile ? `, ${myProfile.first_name}` : ''}</p>
        <h2 className="section-title">Top profile matches</h2>
      </div>

      <div className="card" style={{ marginBottom: '1rem', padding: '1rem' }}>
        <p style={{ fontSize: '0.78rem', color: 'var(--text2)', lineHeight: 1.6 }}>
          These profiles are automatically ranked by opposite sex, same origin, same country and city of residence, age range, and mutual connections. Subscription is not required to browse them.
        </p>
      </div>

      <div className="discover-filters" style={{ marginBottom: '1.25rem' }}>
        <select className="input" value={filterOrigin} onChange={(e) => setFilterOrigin(e.target.value)}>
          <option value="">All origins</option>
          {AFRICAN_COUNTRIES.map((country) => <option key={country}>{country}</option>)}
        </select>
        <input className="input" placeholder="Filter by location" value={filterCity} onChange={(e) => setFilterCity(e.target.value)} />
        <input className="input" type="number" min={18} value={filterAgeMin} onChange={(e) => setFilterAgeMin(Number(e.target.value) || 18)} />
      </div>

      {profiles.length === 0 ? (
        <div className="card" style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.4rem', fontWeight: 300, color: 'var(--text2)' }}>
            No profiles match your filters
          </p>
          <p style={{ fontSize: '0.72rem', color: 'var(--text3)', marginTop: '0.5rem' }}>
            Try widening your location or age filter
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.85rem' }}>
          {profiles.map((profile) => {
            const followState = followStates[profile.user_id] ?? 'none'
            const initials = getInitials(profile.first_name, profile.last_name)
            return (
              <div
                key={profile.id}
                onClick={() => setSelectedProfile(profile)}
                className="card"
                style={{ cursor: 'pointer', padding: '0', overflow: 'hidden' }}
              >
                <div
                  style={{
                    height: '150px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'linear-gradient(160deg, #32214c, #1b132b)',
                  }}
                >
                  {profile.avatar_url ? (
                    <img src={profile.avatar_url} alt={profile.first_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div
                      style={{
                        width: '68px',
                        height: '68px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--purple), var(--pink))',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'var(--font-cormorant)',
                        fontSize: '1.7rem',
                        fontWeight: 300,
                        color: 'var(--bg)',
                      }}
                    >
                      {initials}
                    </div>
                  )}
                </div>

                <div style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
                    <div>
                      <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.15rem' }}>
                        {profile.first_name} {profile.last_name}
                      </p>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '0.2rem' }}>
                        {profile.age} · <span style={{ color: 'var(--info)', fontWeight: 600 }}>Lives in {profile.current_country}</span>
                      </p>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '0.55rem' }}>
                    Origin: {profile.country_of_origin}
                  </p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '0.2rem' }}>
                    City: {profile.city}
                  </p>
                  <button
                    className={followState === 'mutual' ? 'btn btn-primary btn-full' : 'btn btn-ghost btn-full'}
                    style={{ marginTop: '0.9rem' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (followState === 'mutual') {
                        openChat(profile)
                        return
                      }
                      if (followState === 'none' || followState === 'follow_back') void followProfile(profile)
                    }}
                    disabled={followState === 'following'}
                  >
                    {followState === 'mutual' ? 'Open chat' : followState === 'follow_back' ? 'Follow back' : followState === 'following' ? 'Following' : 'Follow'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="discover-pagination">
        <span style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>Page {currentPage}</span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link
            href={`/discover?page=${Math.max(1, currentPage - 1)}`}
            className="btn btn-ghost btn-sm"
            aria-disabled={currentPage <= 1}
          >
            Previous
          </Link>
          <Link
            href={`/discover?page=${currentPage + 1}`}
            className="btn btn-ghost btn-sm"
            aria-disabled={!hasNext}
            style={!hasNext ? { pointerEvents: 'none', opacity: 0.45 } : undefined}
          >
            Next
          </Link>
        </div>
      </div>

      {selectedProfile && (
        <ProfileModal
          profile={{
            ...selectedProfile,
            languages: [],
            interests: [],
          }}
          requestState={followStates[selectedProfile.user_id] ?? 'none'}
          onFollow={() => void followProfile(selectedProfile)}
          onUnfollow={() => void unfollowProfile(selectedProfile)}
          onOpenChat={() => openChat(selectedProfile)}
          onBlock={() => void blockProfile(selectedProfile)}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </div>
  )
}
