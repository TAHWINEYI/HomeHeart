export const HOME_HEART_PLANS = {
  weekday_monthly: {
    amount: 1000,
    currency: 'usd',
    label: 'Weekday Monthly',
    description: 'Full weekday access for one month.',
    accessWindow: 'weekdays',
  },
  weekend_monthly: {
    amount: 500,
    currency: 'usd',
    label: 'Weekend Monthly',
    description: 'Weekend-only access for one month.',
    accessWindow: 'weekends',
  },
} as const

export type HomeHeartPlan = keyof typeof HOME_HEART_PLANS
