'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
})

type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const mountedRef = useRef(false)
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  useEffect(() => {
    mountedRef.current = true
    const params = new URLSearchParams(window.location.search)
    const email = params.get('email')
    if (email) setValue('email', email)

    if (params.get('registered') === '1') {
      toast('Check your email and confirm your account before signing in.')
    }

    if (params.get('confirmed') === '1') {
      toast.success('Email confirmed. You can sign in now.')
    }

    return () => {
      mountedRef.current = false
    }
  }, [setValue])

  async function onSubmit(data: FormData) {
    if (!mountedRef.current) return
    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    })

    if (mountedRef.current) {
      setLoading(false)
    }

    if (error) {
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        toast.error('Invalid email or password. Please check your credentials and try again.')
        return
      }
      if (error.message.toLowerCase().includes('email not confirmed')) {
        toast.error('Please confirm your email address before signing in.')
        return
      }
      toast.error(error.message)
      return
    }

    router.push('/discover')
    router.refresh()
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
          <h2 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.6rem', fontWeight: 300, marginBottom: '1.5rem' }}>
            Welcome back
          </h2>
          <p style={{ fontSize: '0.78rem', color: 'var(--text2)', lineHeight: 1.7, marginBottom: '1rem' }}>
            Sign in to manage requests, matches, subscriptions, and your verified profile.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">Email</label>
              <input className="input" type="email" placeholder="you@example.com" {...register('email')} />
              {errors.email && <p className="input-error">{errors.email.message}</p>}
            </div>
            <div>
              <label className="input-label">Password</label>
              <input className="input" type="password" placeholder="Enter your password" {...register('password')} />
              {errors.password && <p className="input-error">{errors.password.message}</p>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Link href="/forgot-password" style={{ color: 'var(--purple-bright)', fontSize: '0.76rem' }}>
                Forgot password?
              </Link>
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-full"
              style={{ marginTop: '0.5rem', padding: '0.85rem' }}
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in ->'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.78rem', color: 'var(--text2)' }}>
          No account?{' '}
          <Link href="/register" style={{ color: 'var(--purple-bright)' }}>
            Create one
          </Link>
        </p>
      </div>
    </div>
  )
}
