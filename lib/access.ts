export interface ProfileAccessLike {
  created_at?: string | null
}

export interface SubscriptionAccessLike {
  status?: string | null
  access_window?: 'weekdays' | 'weekends' | string | null
  current_period_end?: string | null
}

export function isInFreeWeek(profile?: ProfileAccessLike | null, now: Date = new Date()) {
  if (!profile?.created_at) return false
  const created = new Date(profile.created_at)
  return now.getTime() < created.getTime() + 7 * 24 * 60 * 60 * 1000
}

export function hasAppAccess(
  profile?: ProfileAccessLike | null,
  subscription?: SubscriptionAccessLike | null,
  now: Date = new Date()
) {
  if (isInFreeWeek(profile, now)) return true
  if (!subscription) return false
  if (!['active', 'trialing'].includes(subscription.status ?? '')) return false
  if (subscription.current_period_end && new Date(subscription.current_period_end) < now) return false
  return true
}
