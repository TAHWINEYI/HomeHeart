'use client'

import Link from 'next/link'
import { formatRelativeTime, getInitials } from '@/lib/utils'

interface ConversationProfile {
  first_name: string
  last_name: string
  date_of_birth: string
  city: string
  avatar_url: string | null
}

interface LastMessage {
  content: string
  image_url?: string | null
  sent_at: string
  sender_id: string
}

interface ConversationRowProps {
  matchId: string
  profile: ConversationProfile
  lastMsg: LastMessage | null
  unread: number
  referenceNow: string
}

export function ConversationRow({ matchId, profile, lastMsg, unread, referenceNow }: ConversationRowProps) {
  const initials = getInitials(profile.first_name, profile.last_name)
  const preview = lastMsg
    ? lastMsg.content || (lastMsg.image_url ? 'Photo' : 'Start the conversation…')
    : 'Start the conversation…'

  return (
    <Link href={`/messages/${matchId}`} style={{ textDecoration: 'none' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          padding: '0.85rem 0',
          borderBottom: '1px solid rgba(255,255,255,0.04)',
          cursor: 'pointer',
          transition: 'opacity 0.15s',
        }}
        onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.opacity = '0.75')}
        onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.opacity = '1')}
      >
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            flexShrink: 0,
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #c8a96e, #8b6e3a)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-cormorant)',
            fontSize: '1.1rem',
            color: 'var(--bg)',
          }}
        >
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            initials
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '0.88rem', fontWeight: 500 }}>
            {profile.first_name} {profile.last_name}
          </p>
          <p
            style={{
              fontSize: '0.7rem',
              color: 'var(--text2)',
              marginTop: '1px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {preview}
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
          <span style={{ fontSize: '0.62rem', color: 'var(--text3)' }}>
            {lastMsg ? formatRelativeTime(lastMsg.sent_at, referenceNow) : ''}
          </span>
          {unread > 0 && (
            <span
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: 'var(--gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.6rem',
                fontWeight: 600,
                color: 'var(--bg)',
              }}
            >
              {unread}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
