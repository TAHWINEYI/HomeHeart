'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'

export default function ForgotPasswordPage() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    if (!email.trim()) {
      toast.error('Enter your email address first.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)

    if (error) {
      toast.error(error.message)
      return
    }

    toast.success('Password reset email sent. Check your inbox.')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-12" style={{ background: 'var(--bg)', position: 'relative' }}>
      <div style={{ position: 'absolute', top: '1.25rem', left: '1.25rem' }}>
        <Link href="/" className="btn btn-ghost btn-sm">Home</Link>
      </div>
      <div className="w-full max-w-md animate-fadeUp">
        <div className="text-center mb-10">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.9rem' }}>
            <span className="brand-mark" style={{ overflow: 'hidden', padding: 0 }}>
              <Image src="/home-heart-logo.svg" alt="HomeHeart" width={100} height={100} />
            </span>
            <div style={{ textAlign: 'left' }}>
              <h1 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '2.1rem', fontWeight: 500, color: 'var(--text)' }}>
                HomeHeart
              </h1>
              <p style={{ fontSize: '0.72rem', color: 'var(--text2)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Rooted in culture, ready for love.
              </p>
            </div>
          </div>
        </div>

        <div className="card card-glow" style={{ padding: '1.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.6rem', fontWeight: 300, marginBottom: '1rem' }}>
            Reset your password
          </h2>
          <p style={{ fontSize: '0.78rem', color: 'var(--text2)', lineHeight: 1.7, marginBottom: '1rem' }}>
            Enter the email linked to your account and we will send you a secure reset link.
          </p>
          <label className="input-label">Email</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <button className="btn btn-primary btn-full" style={{ marginTop: '1rem', padding: '0.85rem' }} onClick={() => void submit()} disabled={loading}>
            {loading ? 'Sending reset link...' : 'Send reset link'}
          </button>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.78rem', color: 'var(--text2)' }}>
          Remembered it?{' '}
          <Link href="/login" style={{ color: 'var(--purple-bright)' }}>
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
