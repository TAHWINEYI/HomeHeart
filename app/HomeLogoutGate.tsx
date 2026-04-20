'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

let logoutInFlight = false

export default function HomeLogoutGate() {
  useEffect(() => {
    if (logoutInFlight) return

    const supabase = createClient()
    let cancelled = false

    async function clearSession() {
      logoutInFlight = true

      try {
        await supabase.auth.signOut()
        if (!cancelled) {
          window.history.replaceState(null, '', '/')
        }
      } finally {
        logoutInFlight = false
      }
    }

    void clearSession()

    return () => {
      cancelled = true
    }
  }, [])

  return null
}
