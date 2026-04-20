export type VerificationStatus = 'pending' | 'verified' | 'rejected'
export type SubscriptionStatus = 'inactive' | 'trialing' | 'active' | 'past_due' | 'cancelled'
export type SubscriptionPlan = 'weekday_monthly' | 'weekend_monthly'
export type MatchStatus = 'matched' | 'unmatched'
export type Gender = 'male' | 'female'

// ─── Database row types ─────────────────────────────────

export interface UserProfile {
  id: string
  user_id: string
  first_name: string
  last_name: string
  date_of_birth: string
  gender: Gender
  country_of_origin: string
  current_country: string
  city: string
  profession: string
  bio: string | null
  languages: string[]
  interests: string[]
  avatar_url: string | null
  is_visible: boolean
  verification_status: VerificationStatus
  preferred_min_age: number
  preferred_max_age: number
  created_at: string
  updated_at: string
}

export interface Verification {
  id: string
  user_id: string
  document_type: string
  document_url: string
  issuing_country: string
  status: VerificationStatus
  provider_ref: string | null
  submitted_at: string
  reviewed_at: string | null
}

export interface Subscription {
  id: string
  user_id: string
  stripe_customer_id: string
  stripe_subscription_id: string | null
  plan: SubscriptionPlan
  status: SubscriptionStatus
  access_window: 'weekdays' | 'weekends'
  current_period_end: string | null
  created_at: string
  updated_at: string
}

export interface Match {
  id: string
  user_a_id: string
  user_b_id: string
  compatibility_score: number
  score_reasons: string[] | null
  status: MatchStatus
  matched_at: string | null
  created_at: string
}

export interface Message {
  id: string
  match_id: string
  sender_id: string
  content: string
  is_read: boolean
  sent_at: string
}

// ─── View/enriched types ────────────────────────────────

export interface ProfileWithUser extends UserProfile {
  age: number
}

export interface MatchWithProfile {
  match: Match
  profile: UserProfile
  last_message: Message | null
  unread_count: number
}

// ─── Filter types ───────────────────────────────────────

export interface DiscoverFilters {
  country_of_origin?: string
  city?: string
  age_min?: number
  age_max?: number
  gender?: Gender
  radius?: 'city' | '50km' | '100km' | 'anywhere'
}

export interface UserPreferences {
  age_min: number
  age_max: number
}
