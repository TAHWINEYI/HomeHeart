export const plans = {
  weekday_monthly: {
    stripePriceId: process.env.STRIPE_PRICE_WEEKDAY_MONTHLY ?? '',
    amount: 1000,
    label: 'Weekday Monthly',
    description: 'All weekdays each month after the first free week.',
  },
  weekend_monthly: {
    stripePriceId: process.env.STRIPE_PRICE_WEEKEND_MONTHLY ?? '',
    amount: 500,
    label: 'Weekend Monthly',
    description: 'Weekend-only access each month after the first free week.',
  },
} as const

export type SubscriptionPlan = keyof typeof plans
