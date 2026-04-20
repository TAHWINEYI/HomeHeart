'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { hasAppAccess, isInFreeWeek } from '@/lib/access'
import { getAge, getInitials } from '@/lib/utils'
import toast from 'react-hot-toast'

interface Props {
  profile: any
  subscription: any
  userId: string
  showUpgrade: boolean
  subscriptionResult: string | null
  sessionId: string | null
  followers: Array<{ user_id: string; first_name: string; last_name: string; current_country: string }>
  following: Array<{ user_id: string; first_name: string; last_name: string; current_country: string }>
  stats: {
    followers: number
    following: number
    matches: number
  }
}

export default function ProfileClient({
  profile,
  subscription,
  showUpgrade,
  subscriptionResult,
  sessionId,
  followers,
  following,
  stats,
}: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [portalLoading, setPortalLoading] = useState(false)
  const [syncingSubscription, setSyncingSubscription] = useState(false)

  const initials = profile ? getInitials(profile.first_name, profile.last_name) : '??'
  const age = profile?.date_of_birth ? getAge(profile.date_of_birth) : null
  const subscribed = subscription && ['active', 'trialing'].includes(subscription.status)
  const freeWeek = isInFreeWeek(profile)
  const accessEnabled = hasAppAccess(profile, subscription)

  const accessMessage = useMemo(() => {
    if (freeWeek) return 'Your first week is free. Explore, send interest requests, and use the app before subscription starts.'
    if (subscribed && accessEnabled) return 'Your subscription is active and your access is fully enabled for this plan.'
    return 'Your free week has ended. Choose a plan to keep matching, messaging, and browsing.'
  }, [accessEnabled, freeWeek, subscribed])

  const planLabel = subscription?.plan === 'weekday_monthly'
    ? 'Weekly'
    : subscription?.plan === 'weekend_monthly'
      ? 'Monthly'
      : null

  useEffect(() => {
    if (subscriptionResult === 'success' && sessionId) {
      let cancelled = false

      async function syncSubscription() {
        setSyncingSubscription(true)

        try {
          const res = await fetch('/api/subscriptions/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }),
          })
          const payload = await res.json()

          if (!res.ok) {
            toast.error(payload.error || 'Payment completed, but the subscription could not be refreshed yet.')
            return
          }

          if (!cancelled) {
            toast.success('Subscription activated successfully.')
            router.replace('/profile')
            router.refresh()
          }
        } catch {
          toast.error('Payment completed, but the subscription could not be refreshed yet.')
        } finally {
          if (!cancelled) {
            setSyncingSubscription(false)
          }
        }
      }

      void syncSubscription()

      return () => {
        cancelled = true
      }
    }

    if (subscriptionResult === 'cancelled') {
      toast('Subscription checkout was cancelled.')
      router.replace('/profile')
    }
  }, [router, sessionId, subscriptionResult])

  async function openPortal() {
    setPortalLoading(true)
    try {
      const res = await fetch('/api/subscriptions/portal', { method: 'POST' })
      const { url, error } = await res.json()
      if (error) {
        toast.error(error)
        return
      }
      window.location.href = url
    } finally {
      setPortalLoading(false)
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  if (!profile) {
    return <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading profile...</div>
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.25rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <p className="section-label">Account</p>
        <h2 className="section-title">Your profile</h2>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              flexShrink: 0,
              background: 'linear-gradient(135deg, var(--purple), var(--pink))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-cormorant)',
              fontSize: '1.8rem',
              fontWeight: 300,
              color: 'var(--bg)',
            }}
          >
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              initials
            )}
          </div>
          <div>
            <h3 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.6rem', fontWeight: 300 }}>
              {profile.first_name} {profile.last_name}
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text2)', marginTop: '2px' }}>
              {profile.country_of_origin} · {age ? `${age} years old` : 'Member'}
            </p>
            <p style={{ fontSize: '0.78rem', color: 'var(--info)', marginTop: '4px', fontWeight: 600 }}>
              Lives in {profile.current_country}
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.75rem' }}>
          <div className="card">
            <p className="section-label">Followers</p>
            <strong style={{ fontSize: '1.4rem' }}>{stats.followers}</strong>
          </div>
          <div className="card">
            <p className="section-label">Following</p>
            <strong style={{ fontSize: '1.4rem' }}>{stats.following}</strong>
          </div>
          <div className="card">
            <p className="section-label">Matches</p>
            <strong style={{ fontSize: '1.4rem' }}>{stats.matches}</strong>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="section-label" style={{ marginBottom: '0.5rem' }}>
          Profile details
        </p>
        <p style={{ color: 'var(--text2)', lineHeight: 1.7 }}>
          {profile.bio || 'Add more about yourself to improve trust and matching quality.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        <div className="card">
          <p className="section-label" style={{ marginBottom: '0.75rem' }}>Followers</p>
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {followers.length === 0 && <p style={{ color: 'var(--text2)' }}>No followers yet.</p>}
            {followers.map((person) => (
              <div key={person.user_id}>
                <strong>{person.first_name} {person.last_name}</strong>
                <p style={{ color: 'var(--text2)', marginTop: '0.2rem', fontSize: '0.78rem' }}>{person.current_country}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <p className="section-label" style={{ marginBottom: '0.75rem' }}>Following</p>
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {following.length === 0 && <p style={{ color: 'var(--text2)' }}>You are not following anyone yet.</p>}
            {following.map((person) => (
              <div key={person.user_id}>
                <strong>{person.first_name} {person.last_name}</strong>
                <p style={{ color: 'var(--text2)', marginTop: '0.2rem', fontSize: '0.78rem' }}>{person.current_country}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p className="section-label" style={{ marginBottom: '0.75rem' }}>
          Subscription
        </p>
        <p style={{ color: 'var(--text2)', lineHeight: 1.7 }}>{accessMessage}</p>
        {syncingSubscription && (
          <p style={{ color: 'var(--info)', marginTop: '0.75rem', fontSize: '0.78rem' }}>
            Confirming your payment and activating your plan...
          </p>
        )}
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          {subscribed ? (
            <button className="btn btn-ghost" onClick={openPortal} disabled={portalLoading}>
              {portalLoading ? 'Loading...' : 'Manage subscription'}
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => router.push('/subscribe')}>
              Subscribe now
            </button>
          )}
          <span className="tag">{profile.verification_status}</span>
          {planLabel && <span className="tag">{planLabel}</span>}
          {subscription?.status && <span className="tag">{subscription.status}</span>}
        </div>
      </div>

      <button className="btn btn-ghost btn-full" onClick={signOut}>
        Sign out
      </button>
    </div>
  )
}
