import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { hasAppAccess } from '@/lib/access'
import { notFound } from 'next/navigation'
import ChatClient from './client'

interface Props { params: Promise<{ matchId: string }> }

export default async function ChatPage({ params }: Props) {
  const supabase = await createServerSupabaseClient()
  const admin = createAdminClient()
  const { matchId } = await params
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const referenceNow = new Date().toISOString()

  if (!user) {
    notFound()
  }

  const { data: match } = await admin
    .from('matches')
    .select('id, user_a_id, user_b_id, status')
    .eq('id', matchId)
    .single()

  if (!match || (match.user_a_id !== user!.id && match.user_b_id !== user!.id)) {
    notFound()
  }

  const otherId = match.user_a_id === user!.id ? match.user_b_id : match.user_a_id
  const [subRes, profileRes, otherProfileRes, initialMessagesRes, sentCountRes] = await Promise.all([
    admin
      .from('subscriptions')
      .select('status, access_window, current_period_end')
      .eq('user_id', user!.id)
      .maybeSingle(),
    admin
      .from('profiles')
      .select('created_at')
      .eq('user_id', user!.id)
      .maybeSingle(),
    admin
      .from('profiles')
      .select('first_name, last_name, city, country_of_origin, avatar_url')
      .eq('user_id', otherId)
      .single(),
    admin
      .from('messages')
      .select('*')
      .eq('match_id', matchId)
      .order('sent_at', { ascending: true })
      .limit(50),
    admin
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('match_id', matchId)
      .eq('sender_id', user!.id),
  ])

  const accessEnabled = hasAppAccess(profileRes.data, subRes.data)

  return (
    <ChatClient
      matchId={matchId}
      userId={user!.id}
      otherProfile={otherProfileRes.data!}
      initialMessages={initialMessagesRes.data ?? []}
      canMessageFreely={accessEnabled}
      sentMessageCount={sentCountRes.count ?? 0}
      referenceNow={referenceNow}
    />
  )
}
