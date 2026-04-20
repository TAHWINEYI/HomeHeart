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

  const { matchId } = await req.json().catch(() => ({ matchId: null }))
  if (!matchId || typeof matchId !== 'string') {
    return NextResponse.json({ error: 'Invalid match id.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: match } = await admin
    .from('matches')
    .select('id, user_a_id, user_b_id')
    .eq('id', matchId)
    .single()

  if (!match || (match.user_a_id !== user.id && match.user_b_id !== user.id)) {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 })
  }

  const { error } = await admin
    .from('messages')
    .update({ is_read: true })
    .eq('match_id', matchId)
    .neq('sender_id', user.id)
    .eq('is_read', false)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
