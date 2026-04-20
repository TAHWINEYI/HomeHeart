import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { stripe, PLANS, type PlanKey } from '@/lib/stripe'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Please sign in before subscribing.' }, { status: 401 })
    }

    const { plan } = await req.json()

    if (!PLANS[plan as PlanKey]) {
      return NextResponse.json({ error: 'Invalid subscription plan selected.' }, { status: 400 })
    }

    const selectedPlan = PLANS[plan as PlanKey]

    if (!selectedPlan.id) {
      return NextResponse.json(
        { error: `Stripe price is missing for ${plan}. Add it to ${plan === 'weekday_monthly' ? 'STRIPE_PRICE_WEEKLY' : 'STRIPE_PRICE_MONTHLY'}.` },
        { status: 500 }
      )
    }

    if (
      process.env.STRIPE_SECRET_KEY?.includes('dummy')
      || selectedPlan.id.startsWith('price_dummy')
    ) {
      return NextResponse.json(
        { error: 'Stripe is in placeholder mode. Replace the dummy Stripe secret key and price ids in .env.local to start real checkout.' },
        { status: 500 }
      )
    }

    const admin = createAdminClient()

    let { data: subscription } = await admin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle()

    let customerId = subscription?.stripe_customer_id

    if (!customerId) {
      const {
        data: { user: authUser },
        error: authUserError,
      } = await admin.auth.admin.getUserById(user.id)

      if (authUserError) {
        return NextResponse.json({ error: authUserError.message }, { status: 500 })
      }

      const customer = await stripe.customers.create({
        email: authUser?.email,
        metadata: { supabase_user_id: user.id },
      })

      customerId = customer.id

      const { error: upsertError } = await admin.from('subscriptions').upsert({
        user_id: user.id,
        stripe_customer_id: customerId,
        status: 'inactive',
        plan,
        access_window: selectedPlan.accessWindow,
      })

      if (upsertError) {
        return NextResponse.json({ error: upsertError.message }, { status: 500 })
      }
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: selectedPlan.id, quantity: 1 }],
      success_url: `${appUrl}/profile?subscription=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/profile?subscription=cancelled`,
      metadata: {
        user_id: user.id,
        plan,
        access_window: selectedPlan.accessWindow,
        free_trial_rule: 'first_week_after_registration',
      },
      subscription_data: {
        metadata: {
          user_id: user.id,
          plan,
          access_window: selectedPlan.accessWindow,
          free_trial_rule: 'first_week_after_registration',
        },
      },
    })

    return NextResponse.json({ url: session.url })
  } catch (error: any) {
    console.error('Stripe checkout error:', error)
    return NextResponse.json(
      { error: error?.message || 'Unable to start Stripe checkout right now.' },
      { status: 500 }
    )
  }
}
