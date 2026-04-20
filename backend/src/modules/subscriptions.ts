import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { env } from '../config/env.js'
import { plans, type SubscriptionPlan } from '../lib/plans.js'
import { stripe } from '../lib/stripe.js'
import { supabaseAdmin } from '../lib/supabase.js'

const checkoutSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  plan: z.enum(['weekday_monthly', 'weekend_monthly']),
})

export const subscriptionRoutes: FastifyPluginAsync = async (app) => {
  app.post('/v1/subscriptions/checkout', async (request, reply) => {
    const { userId, email, plan } = checkoutSchema.parse(request.body)

    const selected = plans[plan as SubscriptionPlan]

    const customer = await stripe.customers.create({
      email,
      metadata: { userId },
    })

    const session = await stripe.checkout.sessions.create({
      customer: customer.id,
      mode: 'subscription',
      line_items: [{ price: selected.stripePriceId, quantity: 1 }],
      success_url: `${env.APP_URL}/profile?subscription=success`,
      cancel_url: `${env.APP_URL}/profile?subscription=cancelled`,
      metadata: { userId, plan, free_trial_rule: 'first_week_after_registration' },
    })

    await supabaseAdmin.from('subscriptions').upsert({
      user_id: userId,
      stripe_customer_id: customer.id,
      status: 'inactive',
      plan,
      access_window: plan == 'weekend_monthly' ? 'weekends' : 'weekdays',
    })

    return reply.send({ url: session.url })
  })
}
