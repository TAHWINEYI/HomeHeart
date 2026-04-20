import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
  typescript: true,
})

export const PLANS = {
  weekday_monthly: {
    id: process.env.STRIPE_PRICE_WEEKLY!,
    label: 'Weekly',
    amount: 1000,
    interval: 'week',
    accessWindow: 'weekdays',
    description: 'Weekly full-access plan after the free first week.',
  },
  weekend_monthly: {
    id: process.env.STRIPE_PRICE_MONTHLY!,
    label: 'Monthly',
    amount: 3500,
    interval: 'month',
    accessWindow: 'weekdays',
    description: 'Monthly full-access plan after the free first week.',
  },
} as const

export type PlanKey = keyof typeof PLANS
