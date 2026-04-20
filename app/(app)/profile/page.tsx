import { createServerSupabaseClient } from '@/lib/supabase/server'
import ProfileClient from './client'

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ upgrade?: string; subscription?: string; session_id?: string }>
}) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { upgrade, subscription, session_id } = await searchParams

  const [profileRes, subRes, followersRes, followingRes, matchesRes, followerListRes, followingListRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', user!.id).single(),
    supabase.from('subscriptions').select('*').eq('user_id', user!.id).single(),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_user_id', user!.id),
    supabase.from('follows').select('*', { count: 'exact', head: true }).eq('user_id', user!.id),
    supabase.from('matches').select('*', { count: 'exact', head: true }).or(`user_a_id.eq.${user!.id},user_b_id.eq.${user!.id}`).eq('status', 'matched'),
    supabase.from('follows').select('user_id').eq('following_user_id', user!.id).limit(8),
    supabase.from('follows').select('following_user_id').eq('user_id', user!.id).limit(8),
  ])

  const [followers, following] = await Promise.all([
    Promise.all((followerListRes.data ?? []).map(async (row: any) => {
      const { data } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, current_country')
        .eq('user_id', row.user_id)
        .single()
      return data
    })),
    Promise.all((followingListRes.data ?? []).map(async (row: any) => {
      const { data } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, current_country')
        .eq('user_id', row.following_user_id)
        .single()
      return data
    })),
  ])

  return (
    <ProfileClient
      profile={profileRes.data}
      subscription={subRes.data}
      userId={user!.id}
      showUpgrade={upgrade === '1'}
      subscriptionResult={subscription ?? null}
      sessionId={session_id ?? null}
      followers={followers.filter(Boolean)}
      following={following.filter(Boolean)}
      stats={{
        followers: followersRes.count ?? 0,
        following: followingRes.count ?? 0,
        matches: matchesRes.count ?? 0,
      }}
    />
  )
}