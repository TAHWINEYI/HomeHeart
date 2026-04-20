'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'

export default function ResetPasswordPage() {
  const router = useRouter()
  const supabase = createClient()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.')
      return
    }

    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      toast.error('Password must include an uppercase letter and a number.')
      return
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match.')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (error) {
      toast.error(error.message)
      return
    }

    toast.success('Password updated. You can sign in now.')
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-12" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-md animate-fadeUp">
        <div className="text-center mb-10">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.9rem' }}>
            <span className="brand-mark" style={{ overflow: 'hidden', padding: 0 }}>
              <Image src="/home-heart-logo.svg" alt="HomeHeart" width={74} height={74} />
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
            Choose a new password
          </h2>
          <p style={{ fontSize: '0.78rem', color: 'var(--text2)', lineHeight: 1.7, marginBottom: '1rem' }}>
            Use a strong password with at least 8 characters, one uppercase letter, and one number.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">New password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
            </div>
            <div>
              <label className="input-label">Confirm password</label>
              <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat your new password" />
            </div>
            <button className="btn btn-primary btn-full" style={{ padding: '0.85rem' }} onClick={() => void submit()} disabled={loading}>
              {loading ? 'Updating password...' : 'Update password'}
            </button>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.78rem', color: 'var(--text2)' }}>
          Need to start over?{' '}
          <Link href="/forgot-password" style={{ color: 'var(--purple-bright)' }}>
            Request another link
          </Link>
        </p>
      </div>
    </div>
  )
}
