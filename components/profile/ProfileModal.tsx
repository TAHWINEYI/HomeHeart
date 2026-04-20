'use client'

import { getInitials } from '@/lib/utils'

interface Profile {
  id: string
  user_id: string
  first_name: string
  last_name: string
  country_of_origin: string
  city: string
  current_country: string
  profession: string
  bio: string | null
  languages: string[]
  interests: string[]
  avatar_url: string | null
  membership_approved: boolean
  mutual_count: number
  age: number
}

interface Props {
  profile: Profile
  requestState: 'none' | 'following' | 'follow_back' | 'mutual'
  onFollow: () => void
  onUnfollow: () => void
  onOpenChat: () => void
  onBlock: () => void
  onClose: () => void
}

export default function ProfileModal({
  profile,
  requestState,
  onFollow,
  onUnfollow,
  onOpenChat,
  onBlock,
  onClose,
}: Props) {
  const initials = getInitials(profile.first_name, profile.last_name)

  function primaryAction() {
    if (requestState === 'mutual') {
      onOpenChat()
      onClose()
      return
    }

    onFollow()
  }

  const primaryLabel =
    requestState === 'mutual'
      ? 'Open chat'
      : requestState === 'follow_back'
        ? 'Follow back'
        : requestState === 'following'
          ? 'Following'
          : 'Follow'

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.82)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: 0,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        style={{
          background: 'var(--bg2)',
          border: '1px solid var(--purple-border)',
          borderRadius: '18px 18px 0 0',
          width: '100%',
          maxWidth: '520px',
          padding: '1.75rem 1.5rem 2.5rem',
          maxHeight: '90vh',
          overflowY: 'auto',
          animation: 'fadeUp 0.25s ease',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>×</button>
        </div>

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
              fontSize: '1.7rem',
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
            <h3 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.7rem', fontWeight: 300 }}>
              {profile.first_name} {profile.last_name}
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text2)', marginTop: '4px' }}>
              {profile.age} years old · <span style={{ color: 'var(--info)', fontWeight: 600 }}>Lives in {profile.current_country}</span>
            </p>
            <p style={{ fontSize: '0.72rem', color: 'var(--text2)', marginTop: '4px' }}>
              Origin: {profile.country_of_origin} · City: {profile.city}
            </p>
          </div>
        </div>

        <div className="card" style={{ marginBottom: '1rem' }}>
          <p style={{ fontSize: '0.72rem', color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Profession</p>
          <p style={{ marginTop: '0.45rem' }}>{profile.profession}</p>
        </div>

        {profile.bio && (
          <div className="card" style={{ marginBottom: '1rem' }}>
            <p style={{ color: 'var(--text2)', lineHeight: 1.7 }}>{profile.bio}</p>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
          <button className="btn btn-primary" onClick={primaryAction} disabled={requestState === 'following'}>
            {primaryLabel}
          </button>
          <button className="btn btn-ghost" onClick={onUnfollow} disabled={requestState === 'none'}>
            Unfollow
          </button>
          <button className="btn btn-ghost" onClick={onBlock}>Block user</button>
        </div>
      </div>
    </div>
  )
}
