import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { hasAppAccess, isInFreeWeek } from '@/lib/access'
import { ConversationRow } from './ConversationRow'

export default async function MessagesPage() {
  const supabase = await createServerSupabaseClient()
  const admin = createAdminClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const referenceNow = new Date().toISOString()

  const [{ data: sub }, { data: profile }, { data: matches }] = await Promise.all([
    admin
      .from('subscriptions')
      .select('status, plan, access_window, current_period_end')
      .eq('user_id', user!.id)
      .maybeSingle(),
    admin
      .from('profiles')
      .select('created_at')
      .eq('user_id', user!.id)
      .maybeSingle(),
    admin
      .from('matches')
      .select('id, user_a_id, user_b_id, matched_at')
      .or(`user_a_id.eq.${user!.id},user_b_id.eq.${user!.id}`)
      .eq('status', 'matched')
      .order('matched_at', { ascending: false }),
  ])

  const accessEnabled = hasAppAccess(profile, sub)
  const freeWeek = isInFreeWeek(profile)
  const canViewPhotos = ['active', 'trialing'].includes(sub?.status ?? '')
  const matchRows = matches ?? []
  const otherUserIds = matchRows.map((match: any) => (match.user_a_id === user!.id ? match.user_b_id : match.user_a_id))
  const matchIds = matchRows.map((match: any) => match.id)

  const [profilesRes, messagesRes] = await Promise.all([
    otherUserIds.length === 0
      ? Promise.resolve({ data: [] as any[] })
      : admin
          .from('profiles')
          .select('user_id, first_name, last_name, date_of_birth, city, avatar_url')
          .in('user_id', otherUserIds),
    matchIds.length === 0
      ? Promise.resolve({ data: [] as any[] })
      : admin
          .from('messages')
          .select('match_id, content, image_url, sent_at, sender_id, is_read')
          .in('match_id', matchIds)
          .order('sent_at', { ascending: false }),
  ])

  const profileByUserId = new Map((profilesRes.data ?? []).map((row: any) => [row.user_id, row]))
  const conversationStats = new Map<string, { lastMsg: any | null; unread: number; sentCount: number }>()

  for (const message of messagesRes.data ?? []) {
    const existing = conversationStats.get(message.match_id) ?? { lastMsg: null, unread: 0, sentCount: 0 }
    if (!existing.lastMsg) {
      existing.lastMsg = message
    }
    if (!message.is_read && message.sender_id !== user!.id) {
      existing.unread += 1
    }
    if (message.sender_id === user!.id) {
      existing.sentCount += 1
    }
    conversationStats.set(message.match_id, existing)
  }

  const conversations: Array<{
    match: any
    profile: any
    lastMsg: any | null
    unread: number
    sentCount: number
  }> = matchRows.map((match: any) => {
    const otherId = match.user_a_id === user!.id ? match.user_b_id : match.user_a_id
    const stats = conversationStats.get(match.id) ?? { lastMsg: null, unread: 0, sentCount: 0 }
    return {
      match,
      profile: profileByUserId.get(otherId) ?? null,
      lastMsg: stats.lastMsg,
      unread: stats.unread,
      sentCount: stats.sentCount,
    }
  })

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.25rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <p className="section-label">Inbox</p>
        <h2 className="section-title">Messages</h2>
      </div>

      {!accessEnabled && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <p style={{ color: 'var(--text2)', lineHeight: 1.7 }}>
            {freeWeek
              ? 'You are still in your free week and can keep chatting normally.'
              : 'You can open every chat and send up to 3 trial messages per conversation. Subscribe to continue chatting after that.'}
          </p>
          {!freeWeek && (
            <Link href="/subscribe" className="btn btn-primary btn-sm" style={{ display: 'inline-flex', marginTop: '0.85rem' }}>
              View subscription plans
            </Link>
          )}
        </div>
      )}

      {conversations.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
          <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.4rem', fontWeight: 300, color: 'var(--text2)', marginBottom: '0.5rem' }}>
            No conversations yet
          </p>
          <p style={{ fontSize: '0.72rem', color: 'var(--text3)' }}>
            Follow someone or open a follower chat to start the conversation
          </p>
          <Link href="/discover" className="btn btn-primary btn-sm" style={{ display: 'inline-flex', marginTop: '1.25rem', textDecoration: 'none' }}>
            Discover profiles {'->'}
          </Link>
        </div>
      ) : (
        <div>
          {conversations.map(({ match, profile, lastMsg, unread, sentCount }) => {
            if (!profile) return null
            return (
              <div key={match.id} style={{ position: 'relative' }}>
                <ConversationRow
                  matchId={match.id}
                  profile={{ ...profile, avatar_url: canViewPhotos ? profile.avatar_url : null }}
                  lastMsg={lastMsg ?? null}
                  unread={unread}
                  referenceNow={referenceNow}
                />
                {!accessEnabled && sentCount >= 3 && (
                  <span className="tag" style={{ position: 'absolute', right: 0, top: '0.8rem' }}>
                    Subscribe to continue
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
