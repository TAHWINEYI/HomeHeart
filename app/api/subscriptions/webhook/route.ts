import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import Stripe from 'stripe'

export const dynamic = 'force-dynamic'

// Stripe requires the raw body for webhook signature verification
export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err: any) {
    console.error('Webhook signature failed:', err.message)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const admin = createAdminClient()

  async function syncSubscription(stripeSubId: string) {
    const stripeSub = await stripe.subscriptions.retrieve(stripeSubId)
    const customerId = stripeSub.customer as string

    // Find our user by Stripe customer ID
    const { data: sub } = await admin
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_customer_id', customerId)
      .single()

    if (!sub) { console.error('No user found for customer:', customerId); return }

    // Map Stripe status to our status
    const statusMap: Record<string, string> = {
      active: 'active',
      trialing: 'trialing',
      past_due: 'past_due',
      canceled: 'cancelled',
      unpaid: 'past_due',
      incomplete: 'inactive',
      incomplete_expired: 'inactive',
    }

    const plan = stripeSub.metadata?.plan ??
      (stripeSub.items.data[0]?.price.id === process.env.STRIPE_PRICE_MONTHLY ? 'weekend_monthly' : 'weekday_monthly')

    const mappedStatus = statusMap[stripeSub.status] ?? 'inactive'

    await admin.from('subscriptions').update({
      stripe_subscription_id: stripeSub.id,
      status: mappedStatus,
      plan: plan as 'weekday_monthly' | 'weekend_monthly',
      access_window: 'weekdays',
      current_period_end: new Date(stripeSub.current_period_end * 1000).toISOString(),
    }).eq('user_id', sub.user_id)

    if (['active', 'trialing'].includes(mappedStatus)) {
      await admin
        .from('profiles')
        .update({ account_status: 'active', is_visible: true })
        .eq('user_id', sub.user_id)
    }
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      if (session.subscription) {
        await syncSubscription(session.subscription as string)
      }
      break
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      await syncSubscription(sub.id)
      break
    }
    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice
      if (invoice.subscription) {
        await syncSubscription(invoice.subscription as string)
      }
      break
    }
    default:
      break
  }

  return NextResponse.json({ received: true })
}
