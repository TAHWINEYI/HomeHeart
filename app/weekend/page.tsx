'use client'

import { useEffect, useState } from 'react'
import { formatCountdown, secondsUntilWeekend } from '@/lib/weekend'

export default function WeekendPage() {
  const [countdown, setCountdown] = useState('')

  useEffect(() => {
    function tick() {
      const secs = secondsUntilWeekend()
      setCountdown(formatCountdown(secs))
    }

    tick()
    const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [])

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        background: 'var(--bg)',
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: '340px' }}>
        <div style={{ fontSize: '3.5rem', marginBottom: '1.25rem' }}>Moon</div>
        <h1 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '2rem', fontWeight: 300, marginBottom: '0.75rem' }}>
          Weekdays are for rest
        </h1>
        <p style={{ fontSize: '0.82rem', color: 'var(--text2)', lineHeight: 1.8, marginBottom: '2rem' }}>
          HomeHeart opens every Saturday and Sunday. We built it this way intentionally so every conversation starts with purpose, not habit.
        </p>
        <div className="card" style={{ background: 'var(--purple-dim)', borderColor: 'var(--purple-border)', marginBottom: '1.5rem' }}>
          <p style={{ fontSize: '0.62rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--purple-bright)', marginBottom: '0.4rem' }}>
            Opens in
          </p>
          <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: '2.2rem', fontWeight: 300, color: 'var(--text)' }}>
            {countdown || '...'}
          </p>
        </div>
        <p style={{ fontSize: '0.68rem', color: 'var(--text3)', lineHeight: 1.7 }}>
          Your profile is still visible to potential matches. You&apos;ll be notified when the weekend opens.
        </p>
      </div>
    </div>
  )
}
