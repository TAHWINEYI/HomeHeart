export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type TableDef<Row, Insert, Update> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<
        {
          id: string
          user_id: string
          first_name: string
          last_name: string
          date_of_birth: string
          gender: 'male' | 'female'
          country_of_origin: string
          current_country: string
          city: string
          profession: string
          bio: string | null
          languages: string[]
          interests: string[]
          avatar_url: string | null
          verification_status: 'pending' | 'verified' | 'rejected'
          preferred_min_age: number
          preferred_max_age: number
          is_visible: boolean
          created_at: string
          updated_at: string
        },
        {
          id?: string
          user_id: string
          first_name: string
          last_name: string
          date_of_birth: string
          gender: 'male' | 'female'
          country_of_origin: string
          current_country: string
          city: string
          profession: string
          bio?: string | null
          languages?: string[]
          interests?: string[]
          avatar_url?: string | null
          verification_status?: 'pending' | 'verified' | 'rejected'
          preferred_min_age?: number
          preferred_max_age?: number
          is_visible?: boolean
          created_at?: string
          updated_at?: string
        },
        {
          first_name?: string
          last_name?: string
          date_of_birth?: string
          gender?: 'male' | 'female'
          country_of_origin?: string
          current_country?: string
          city?: string
          profession?: string
          bio?: string | null
          languages?: string[]
          interests?: string[]
          avatar_url?: string | null
          verification_status?: 'pending' | 'verified' | 'rejected'
          preferred_min_age?: number
          preferred_max_age?: number
          is_visible?: boolean
          updated_at?: string
        }
      >
      verifications: TableDef<
        {
          id: string
          user_id: string
          document_type: 'passport' | 'national_id'
          document_url: string
          issuing_country: string
          provider_ref: string | null
          status: 'pending' | 'verified' | 'rejected'
          submitted_at: string
          reviewed_at: string | null
        },
        {
          id?: string
          user_id: string
          document_type: 'passport' | 'national_id'
          document_url: string
          issuing_country: string
          provider_ref?: string | null
          status?: 'pending' | 'verified' | 'rejected'
          submitted_at?: string
          reviewed_at?: string | null
        },
        {
          document_type?: 'passport' | 'national_id'
          document_url?: string
          issuing_country?: string
          provider_ref?: string | null
          status?: 'pending' | 'verified' | 'rejected'
          reviewed_at?: string | null
        }
      >
      subscriptions: TableDef<
        {
          id: string
          user_id: string
          stripe_customer_id: string
          stripe_subscription_id: string | null
          plan: 'weekday_monthly' | 'weekend_monthly'
          status: 'inactive' | 'trialing' | 'active' | 'past_due' | 'cancelled'
          access_window: 'weekdays' | 'weekends'
          current_period_end: string | null
          created_at: string
          updated_at: string
        },
        {
          id?: string
          user_id: string
          stripe_customer_id: string
          stripe_subscription_id?: string | null
          plan: 'weekday_monthly' | 'weekend_monthly'
          status?: 'inactive' | 'trialing' | 'active' | 'past_due' | 'cancelled'
          access_window?: 'weekdays' | 'weekends'
          current_period_end?: string | null
          created_at?: string
          updated_at?: string
        },
        {
          stripe_customer_id?: string
          stripe_subscription_id?: string | null
          plan?: 'weekday_monthly' | 'weekend_monthly'
          status?: 'inactive' | 'trialing' | 'active' | 'past_due' | 'cancelled'
          access_window?: 'weekdays' | 'weekends'
          current_period_end?: string | null
          updated_at?: string
        }
      >
      likes: TableDef<
        {
          id: string
          liker_id: string
          liked_id: string
          created_at: string
        },
        {
          id?: string
          liker_id: string
          liked_id: string
          created_at?: string
        },
        {
          liker_id?: string
          liked_id?: string
        }
      >
      matches: TableDef<
        {
          id: string
          user_a_id: string
          user_b_id: string
          compatibility_score: number
          score_reasons: string[] | null
          status: 'matched' | 'unmatched'
          matched_at: string
          created_at: string
        },
        {
          id?: string
          user_a_id: string
          user_b_id: string
          compatibility_score?: number
          score_reasons?: string[] | null
          status?: 'matched' | 'unmatched'
          matched_at?: string
          created_at?: string
        },
        {
          compatibility_score?: number
          score_reasons?: string[] | null
          status?: 'matched' | 'unmatched'
          matched_at?: string
        }
      >
      messages: TableDef<
        {
          id: string
          match_id: string
          sender_id: string
          content: string
          image_url: string | null
          is_read: boolean
          sent_at: string
        },
        {
          id?: string
          match_id: string
          sender_id: string
          content: string
          image_url?: string | null
          is_read?: boolean
          sent_at?: string
        },
        {
          content?: string
          image_url?: string | null
          is_read?: boolean
        }
      >
    }
    Views: Record<string, never>
    Functions: {
      get_match_suggestions: {
        Args: {
          p_user_id: string
          p_limit?: number
          p_offset?: number
          p_origin_filter?: string | null
          p_location_filter?: string | null
          p_min_age?: number | null
          p_max_age?: number | null
        }
        Returns: {
          id: string
          user_id: string
          first_name: string
          last_name: string
          age: number
          gender: 'male' | 'female'
          country_of_origin: string
          current_country: string
          city: string
          profession: string
          bio: string | null
          avatar_url: string | null
          membership_approved: boolean
          mutual_count: number
          compatibility_score: number
          score_reasons: string[]
        }[]
      }
      get_discover_profiles: {
        Args: { p_user_id: string; p_limit?: number; p_offset?: number }
        Returns: {
          id: string
          user_id: string
          first_name: string
          last_name: string
          age: number
          gender: 'male' | 'female'
          country_of_origin: string
          current_country: string
          city: string
          profession: string
          bio: string | null
          avatar_url: string | null
          compatibility_score: number
          score_reasons: string[]
        }[]
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
