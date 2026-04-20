import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { stripe } from '@/lib/stripe'

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { sessionId } = await req.json().catch(() => ({ sessionId: null }))
  const admin = createAdminClient()

  const { data: currentRow } = await admin
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', user.id)
    .single()

  const statusMap: Record<string, string> = {
    active: 'active',
    trialing: 'trialing',
    past_due: 'past_due',
    canceled: 'cancelled',
    unpaid: 'past_due',
    incomplete: 'inactive',
    incomplete_expired: 'inactive',
  }

  let stripeSubscriptionId: string | null = null
  let stripeCustomerId = currentRow?.stripe_customer_id ?? null

  if (sessionId) {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription'],
    })

    if (session.metadata?.user_id && session.metadata.user_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    stripeCustomerId = typeof session.customer === 'string' ? session.customer : stripeCustomerId
    stripeSubscriptionId =
      typeof session.subscription === 'string'
        ? session.subscription
        : session.subscription?.id ?? null
  }

  if (!stripeSubscriptionId && stripeCustomerId) {
    const subs = await stripe.subscriptions.list({
      customer: stripeCustomerId,
      status: 'all',
      limit: 5,
    })

    stripeSubscriptionId = subs.data
      .sort((a, b) => b.created - a.created)
      .find((sub) => ['active', 'trialing', 'past_due'].includes(sub.status))?.id ?? null
  }

  if (!stripeSubscriptionId) {
    return NextResponse.json({ synced: false, error: 'No active subscription found yet' }, { status: 404 })
  }

  const stripeSub = await stripe.subscriptions.retrieve(stripeSubscriptionId)
  const plan =
    stripeSub.metadata?.plan ??
    (stripeSub.items.data[0]?.price.id === process.env.STRIPE_PRICE_MONTHLY
      ? 'weekend_monthly'
      : 'weekday_monthly')

  await admin
    .from('subscriptions')
    .upsert({
      user_id: user.id,
      stripe_customer_id: stripeCustomerId,
      stripe_subscription_id: stripeSub.id,
      status: statusMap[stripeSub.status] ?? 'inactive',
      plan: plan as 'weekday_monthly' | 'weekend_monthly',
      access_window: 'weekdays',
      current_period_end: new Date(stripeSub.current_period_end * 1000).toISOString(),
    })

  if (['active', 'trialing'].includes(statusMap[stripeSub.status] ?? 'inactive')) {
    await admin
      .from('profiles')
      .update({ account_status: 'active', is_visible: true })
      .eq('user_id', user.id)
  }

  return NextResponse.json({
    synced: true,
    status: statusMap[stripeSub.status] ?? 'inactive',
    plan,
  })
}
