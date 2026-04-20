import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  const { data: matches, error: matchesError } = await admin
    .from('matches')
    .select('id')
    .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`)
    .eq('status', 'matched')

  if (matchesError) {
    return NextResponse.json({ error: matchesError.message }, { status: 500 })
  }

  const matchIds = (matches ?? []).map((row: any) => row.id)
  if (matchIds.length === 0) {
    return NextResponse.json({ count: 0 })
  }

  const { count, error } = await admin
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .in('match_id', matchIds)
    .eq('is_read', false)
    .neq('sender_id', user.id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ count: count ?? 0 })
}
