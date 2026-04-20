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
  firstName: z.string().min(2, 'Enter your name'),
  lastName: z.string().min(2, 'Enter your surname'),
  preferredProfileName: z.string().optional(),
  email: z.string().email('Enter a valid email'),
  password: z.string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Add at least one uppercase letter')
    .regex(/[0-9]/, 'Add at least one number'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

type FormData = z.infer<typeof schema>

export default function RegisterPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const mountedRef = useRef(false)
  const avatarObjectUrlRef = useRef<string | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (avatarObjectUrlRef.current) {
        URL.revokeObjectURL(avatarObjectUrlRef.current)
      }
    }
  }, [])

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function persistPendingAvatar(file?: File | null) {
    if (!file) {
      sessionStorage.removeItem('homeheart.pendingAvatar')
      return
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(file)
    })

    sessionStorage.setItem('homeheart.pendingAvatar', dataUrl)
  }

  async function onSubmit(data: FormData) {
    if (!mountedRef.current) return
    setLoading(true)

    sessionStorage.setItem('homeheart.firstName', data.firstName)
    sessionStorage.setItem('homeheart.lastName', data.lastName)
    sessionStorage.setItem('homeheart.preferredProfileName', data.preferredProfileName?.trim() || '')

    const avatarInput = document.getElementById('register-avatar') as HTMLInputElement | null
    const avatarFile = avatarInput?.files?.[0] ?? null
    await persistPendingAvatar(avatarFile)

    const emailRedirectTo = `${window.location.origin}/login?confirmed=1&email=${encodeURIComponent(data.email)}`

    const { data: signUpData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo,
        data: {
          first_name: data.firstName,
          last_name: data.lastName,
          preferred_profile_name: data.preferredProfileName,
        },
      },
    })

    if (mountedRef.current) {
      setLoading(false)
    }

    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        toast.error('An account with this email already exists. Please sign in instead.')
        router.push(`/login?email=${encodeURIComponent(data.email)}`)
        return
      }
      toast.error(error.message)
      return
    }

    if (!signUpData.user) {
      toast.error('We could not create your account. Please try again.')
      return
    }

    toast.success('Account created. Please verify your email before signing in.')
    router.push(`/login?email=${encodeURIComponent(data.email)}&registered=1`)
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
            Create account
          </h2>
          <p style={{ fontSize: '0.78rem', color: 'var(--text2)', lineHeight: 1.7, marginBottom: '1rem' }}>
            Start with one free week, then choose the weekly or monthly plan that fits your rhythm when you are ready.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="input-label">Name</label>
                <input className="input" type="text" placeholder="First name" {...register('firstName')} />
                {errors.firstName && <p className="input-error">{errors.firstName.message}</p>}
              </div>
              <div>
                <label className="input-label">Surname</label>
                <input className="input" type="text" placeholder="Last name" {...register('lastName')} />
                {errors.lastName && <p className="input-error">{errors.lastName.message}</p>}
              </div>
            </div>
            <div>
              <label className="input-label">Preferred profile name</label>
              <input className="input" type="text" placeholder="How should members know you?" {...register('preferredProfileName')} />
              {errors.preferredProfileName && <p className="input-error">{errors.preferredProfileName.message}</p>}
            </div>
            <div>
              <label className="input-label">Profile picture</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                <input
                  id="register-avatar"
                  className="input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) {
                      if (avatarObjectUrlRef.current) {
                        URL.revokeObjectURL(avatarObjectUrlRef.current)
                        avatarObjectUrlRef.current = null
                      }
                      setAvatarPreview(null)
                      return
                    }
                    if (avatarObjectUrlRef.current) {
                      URL.revokeObjectURL(avatarObjectUrlRef.current)
                    }
                    const objectUrl = URL.createObjectURL(file)
                    avatarObjectUrlRef.current = objectUrl
                    setAvatarPreview(objectUrl)
                  }}
                />
                {avatarPreview && (
                  <img src={avatarPreview} alt="Avatar preview" style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }} />
                )}
              </div>
            </div>
            <div>
              <label className="input-label">Email</label>
              <input className="input" type="email" placeholder="you@example.com" {...register('email')} />
              {errors.email && <p className="input-error">{errors.email.message}</p>}
            </div>
            <div>
              <label className="input-label">Password</label>
              <input className="input" type="password" placeholder="Min. 8 characters" {...register('password')} />
              {errors.password && <p className="input-error">{errors.password.message}</p>}
            </div>
            <div>
              <label className="input-label">Confirm password</label>
              <input className="input" type="password" placeholder="Repeat your password" {...register('confirmPassword')} />
              {errors.confirmPassword && <p className="input-error">{errors.confirmPassword.message}</p>}
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-full"
              style={{ marginTop: '0.5rem', padding: '0.85rem' }}
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create account ->'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.78rem', color: 'var(--text2)' }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: 'var(--purple-bright)' }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
