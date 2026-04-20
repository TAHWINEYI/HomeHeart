/**
 * ⚠️  DO NOT import from this file.
 *
 * The Supabase client has been split into three separate modules to prevent
 * next/headers from leaking into the client bundle:
 *
 *   • Client Components  →  import { createClient }              from '@/lib/supabase/client'
 *   • Server Components  →  import { createServerSupabaseClient } from '@/lib/supabase/server'
 *   • API Route Handlers →  import { createAdminClient }          from '@/lib/supabase/admin'
 *
 * See lib/supabase/ directory.
 */

export {}
