import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const admin = createAdminClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: me } = await supabase.from('profiles').select('role').eq('user_id', user.id).single()
  if (me?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { userId, action } = await req.json()

  if (action === 'delete') {
    await admin.auth.admin.deleteUser(userId)
    return NextResponse.json({ ok: true })
  }

  if (action === 'approve') {
    await admin
      .from('profiles')
      .update({ account_status: 'active', is_visible: true })
      .eq('user_id', userId)
    return NextResponse.json({ ok: true })
  }

  if (action === 'suspend' || action === 'restore') {
    await admin
      .from('profiles')
      .update({ account_status: action === 'suspend' ? 'suspended' : 'active', is_visible: action !== 'suspend' })
      .eq('user_id', userId)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
