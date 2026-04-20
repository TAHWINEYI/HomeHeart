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

  const body = await req.json().catch(() => null)
  const matchId = body?.matchId
  const content = typeof body?.content === 'string' ? body.content.trim() : ''
  const imageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl : null

  if (!matchId || typeof matchId !== 'string') {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 400 })
  }

  if (!content && !imageUrl) {
    return NextResponse.json({ error: 'Message content is required.' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { data: match } = await admin
    .from('matches')
    .select('id, user_a_id, user_b_id')
    .eq('id', matchId)
    .single()

  if (!match || (match.user_a_id !== user.id && match.user_b_id !== user.id)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  const { data, error } = await admin
    .from('messages')
    .insert({
      match_id: matchId,
      sender_id: user.id,
      content,
      image_url: imageUrl,
    })
    .select()
    .single()

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Failed to send message.' }, { status: 500 })
  }

  return NextResponse.json({ message: data })
}
