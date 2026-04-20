import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { otherUserId } = await req.json().catch(() => ({ otherUserId: null }))

  if (!otherUserId || typeof otherUserId !== 'string' || otherUserId === user.id) {
    return NextResponse.json({ error: 'Invalid chat target.' }, { status: 400 })
  }

  const admin = createAdminClient()

  const [{ data: blocked }, { data: existingMatch }, { data: followLink }] = await Promise.all([
    admin
      .from('blocked_users')
      .select('id')
      .or(`and(user_id.eq.${user.id},blocked_user_id.eq.${otherUserId}),and(user_id.eq.${otherUserId},blocked_user_id.eq.${user.id})`)
      .maybeSingle(),
    admin
      .from('matches')
      .select('id')
      .or(`and(user_a_id.eq.${user.id},user_b_id.eq.${otherUserId}),and(user_a_id.eq.${otherUserId},user_b_id.eq.${user.id})`)
      .eq('status', 'matched')
      .maybeSingle(),
    admin
      .from('follows')
      .select('id')
      .or(`and(user_id.eq.${user.id},following_user_id.eq.${otherUserId}),and(user_id.eq.${otherUserId},following_user_id.eq.${user.id})`)
      .limit(1)
      .maybeSingle(),
  ])

  if (blocked) {
    return NextResponse.json({ error: 'Chat is unavailable for this profile.' }, { status: 403 })
  }

  if (existingMatch?.id) {
    return NextResponse.json({ matchId: existingMatch.id })
  }

  if (!followLink) {
    return NextResponse.json({ error: 'Follow this user first to open chat.' }, { status: 403 })
  }

  const { data: matchRow, error } = await admin
    .from('matches')
    .upsert({
      user_a_id: user.id < otherUserId ? user.id : otherUserId,
      user_b_id: user.id < otherUserId ? otherUserId : user.id,
      status: 'matched',
    })
    .select('id')
    .single()

  if (error || !matchRow?.id) {
    return NextResponse.json({ error: error?.message || 'Unable to open chat right now.' }, { status: 500 })
  }

  return NextResponse.json({ matchId: matchRow.id })
}
