import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getAge } from '@/lib/utils'
import { scoreCandidate, type ViewerProfile } from '@/server/matching/score'
import DiscoverClient from './client'

type RawProfile = {
  id: string
  user_id: string
  first_name: string
  last_name: string
  date_of_birth: string
  gender: 'male' | 'female'
  country_of_origin: string
  current_country: string
  city: string
  profession: string
  bio: string | null
  avatar_url: string | null
  is_visible: boolean
  preferred_min_age: number
  preferred_max_age: number
  verification_status: string
}

type RankedProfile = {
  id: string
  user_id: string
  first_name: string
  last_name: string
  age: number
  gender: 'male' | 'female'
  country_of_origin: string
  current_country: string
  city: string
  profession: string
  bio: string | null
  avatar_url: string | null
  membership_approved: boolean
  mutual_count: number
  compatibility_score: number
  score_reasons: string[]
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const { page } = await searchParams
  const currentPage = Math.max(1, Number(page ?? '1') || 1)
  const pageSize = 10
  const { data: blockRows } = await supabase
    .from('blocked_users')
    .select('user_id, blocked_user_id')
    .or(`user_id.eq.${user!.id},blocked_user_id.eq.${user!.id}`)

  const blockedIds = new Set(
    (blockRows ?? []).map((row: any) => (row.user_id === user!.id ? row.blocked_user_id : row.user_id))
  )

  const { data: myProfile } = await supabase
    .from('profiles')
    .select('first_name, verification_status, date_of_birth, gender, country_of_origin, current_country, city, profession, preferred_min_age, preferred_max_age')
    .eq('user_id', user!.id)
    .single()

  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('status')
    .eq('user_id', user!.id)
    .single()

  const canViewPhotos = ['active', 'trialing'].includes(subscription?.status ?? '')

  let rankedProfiles: RankedProfile[] = []

  const rpcResult = await supabase.rpc('get_match_suggestions', {
    p_user_id: user!.id,
    p_limit: pageSize,
    p_offset: (currentPage - 1) * pageSize,
  })

  if ((rpcResult.data?.length ?? 0) > 0) {
    rankedProfiles = (rpcResult.data ?? [])
      .filter((profile: any) => !blockedIds.has(profile.user_id))
      .map((profile: any) => ({
        ...profile,
        avatar_url: canViewPhotos ? profile.avatar_url : null,
      }))
  } else {
    const { data: allProfiles } = await supabase
      .from('profiles')
      .select('id, user_id, first_name, last_name, date_of_birth, gender, country_of_origin, current_country, city, profession, bio, avatar_url, is_visible, preferred_min_age, preferred_max_age, verification_status')
      .neq('user_id', user!.id)
      .eq('account_status', 'active')

    const { data: follows } = await supabase
      .from('follows')
      .select('user_id, following_user_id')
      .or(`user_id.eq.${user!.id},following_user_id.eq.${user!.id}`)

    const viewer: ViewerProfile | null = myProfile
      ? {
        gender: myProfile.gender,
        age: getAge(myProfile.date_of_birth),
        country_of_origin: myProfile.country_of_origin,
        current_country: myProfile.current_country,
        city: myProfile.city,
        profession: myProfile.profession,
        preferred_min_age: myProfile.preferred_min_age,
        preferred_max_age: myProfile.preferred_max_age,
      }
      : null

    if (viewer) {
      const viewerFollowing = new Set((follows ?? []).filter((row: any) => row.user_id === user!.id).map((row: any) => row.following_user_id))

      rankedProfiles = (allProfiles ?? [])
        .filter((profile: RawProfile) => profile.gender !== viewer.gender && !blockedIds.has(profile.user_id))
        .map((profile: RawProfile) => {
          const base = scoreCandidate(viewer, {
            gender: profile.gender,
            age: getAge(profile.date_of_birth),
            country_of_origin: profile.country_of_origin,
            current_country: profile.current_country,
            city: profile.city,
            profession: profile.profession,
          })

          const candidateFollowing = new Set(
            (follows ?? [])
              .filter((row: any) => row.user_id === profile.user_id)
              .map((row: any) => row.following_user_id)
          )

          let mutualCount = 0
          viewerFollowing.forEach((followedId) => {
            if (candidateFollowing.has(followedId)) mutualCount += 1
          })

          return {
            id: profile.id,
            user_id: profile.user_id,
            first_name: profile.first_name,
            last_name: profile.last_name,
            age: getAge(profile.date_of_birth),
            gender: profile.gender,
            country_of_origin: profile.country_of_origin,
            current_country: profile.current_country,
            city: profile.city,
            profession: profile.profession,
            bio: profile.bio,
            avatar_url: canViewPhotos ? profile.avatar_url : null,
            membership_approved: profile.is_visible,
            mutual_count: mutualCount,
            compatibility_score: Math.min(100, base.score + Math.min(mutualCount * 8, 24)),
            score_reasons: mutualCount > 0 ? [...base.reasons, 'mutual_connections'] : base.reasons,
          }
        })
        .sort((a: RankedProfile, b: RankedProfile) => b.compatibility_score - a.compatibility_score || b.mutual_count - a.mutual_count || a.age - b.age)
        .slice((currentPage - 1) * pageSize, currentPage * pageSize)
    }
  }

  return (
    <DiscoverClient
      initialProfiles={rankedProfiles ?? []}
      myProfile={myProfile ? { first_name: myProfile.first_name, verification_status: myProfile.verification_status } : null}
      userId={user!.id}
      currentPage={currentPage}
      hasNext={(rankedProfiles?.length ?? 0) === pageSize}
    />
  )
}
