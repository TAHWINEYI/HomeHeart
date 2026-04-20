'use client'

import Link from 'next/link'
import { getAge, getInitials } from '@/lib/utils'

interface MatchProfile {
  first_name: string
  last_name: string
  date_of_birth: string
  country_of_origin: string
  city: string
  profession: string
  avatar_url: string | null
  verification_status: string
}

interface Message {
  content: string
  image_url?: string | null
  sent_at: string
  sender_id: string
}

interface MatchCardProps {
  matchId: string
  profile: MatchProfile
  lastMsg: Message | null
  unread: number
}

export function MatchCard({ matchId, profile, lastMsg, unread }: MatchCardProps) {
  const initials = getInitials(profile.first_name, profile.last_name)
  const age = getAge(profile.date_of_birth)
  const preview = lastMsg ? lastMsg.content || (lastMsg.image_url ? 'Photo' : '') : ''

  return (
    <Link key={matchId} href={`/messages/${matchId}`} style={{ textDecoration: 'none' }}>
      <div
        style={{
          background: 'var(--bg3)',
          border: '1px solid rgba(200,169,110,0.08)',
          borderRadius: '12px',
          overflow: 'hidden',
          transition: 'border-color 0.2s, transform 0.2s',
          cursor: 'pointer',
        }}
        onMouseEnter={(e) => {
          ;(e.currentTarget as HTMLDivElement).style.borderColor = 'var(--gold-border)'
          ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)'
        }}
        onMouseLeave={(e) => {
          ;(e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(200,169,110,0.08)'
          ;(e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'
        }}
      >
        <div
          style={{
            height: '120px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(160deg, #1e1a12, #12100c)',
            position: 'relative',
          }}
        >
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #c8a96e, #8b6e3a)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-cormorant)',
                fontSize: '1.4rem',
                fontWeight: 300,
                color: 'var(--bg)',
              }}
            >
              {initials}
            </div>
          )}
          <div style={{ position: 'absolute', top: '7px', left: '7px' }}>
            <span className="badge badge-verified" style={{ fontSize: '0.52rem' }}>
              ✦ Match
            </span>
          </div>
          {unread > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '7px',
                right: '7px',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: 'var(--gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.58rem',
                fontWeight: 600,
                color: 'var(--bg)',
              }}
            >
              {unread}
            </div>
          )}
        </div>
        <div style={{ padding: '0.75rem' }}>
          <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1rem', fontWeight: 400 }}>
            {profile.first_name} {profile.last_name}
          </p>
          <p style={{ fontSize: '0.62rem', color: 'var(--text2)', marginTop: '1px' }}>
            {profile.city} · {age}
          </p>
          {lastMsg ? (
            <p
              style={{
                fontSize: '0.65rem',
                color: 'var(--text3)',
                marginTop: '0.35rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {preview}
            </p>
          ) : (
            <p style={{ fontSize: '0.65rem', color: 'var(--gold)', marginTop: '0.35rem' }}>Say hello →</p>
          )}
        </div>
      </div>
    </Link>
  )
}
