'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { AFRICAN_COUNTRIES, DIASPORA_COUNTRIES, LANGUAGES } from '@/lib/utils'

const INTERESTS = [
  'Music', 'Travel', 'Football', 'Cooking', 'Reading', 'Dance',
  'Art', 'Fashion', 'Fitness', 'Business', 'Tech', 'Film',
]

export default function OnboardPage() {
  const router = useRouter()
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const avatarRef = useRef<HTMLInputElement>(null)
  const mountedRef = useRef(false)

  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'female',
    country_of_origin: '',
    current_country: '',
    city: '',
    profession: '',
    bio: '',
    preferred_min_age: 24,
    preferred_max_age: 42,
  })
  const [languages, setLanguages] = useState<string[]>([])
  const [interests, setInterests] = useState<string[]>([])
  const [docUploaded, setDocUploaded] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [documentType, setDocumentType] = useState<'passport' | 'national_id'>('passport')

  useEffect(() => {
    mountedRef.current = true

    async function ensureSession() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        toast('Please sign in before completing your profile.')
        router.push('/login')
        return
      }

      const preferredProfileName = session.user.user_metadata?.preferred_profile_name as string | undefined
      const metadataFirstName = (session.user.user_metadata?.first_name as string | undefined) || sessionStorage.getItem('homeheart.firstName') || ''
      const metadataLastName = (session.user.user_metadata?.last_name as string | undefined) || sessionStorage.getItem('homeheart.lastName') || ''

      if (mountedRef.current && preferredProfileName) {
        setForm((prev) => ({
          ...prev,
          first_name: prev.first_name || preferredProfileName,
        }))
      } else if (mountedRef.current && metadataFirstName) {
        setForm((prev) => ({
          ...prev,
          first_name: prev.first_name || metadataFirstName,
        }))
      }

      if (mountedRef.current && metadataLastName) {
        setForm((prev) => ({
          ...prev,
          last_name: prev.last_name || metadataLastName,
        }))
      }

      const pendingAvatar = sessionStorage.getItem('homeheart.pendingAvatar')
      if (pendingAvatar && mountedRef.current) {
        setAvatarPreview(pendingAvatar)
      }
    }

    void ensureSession()

    return () => {
      mountedRef.current = false
    }
  }, [router, supabase])

  function updateField(name: string, value: string | number) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function toggleItem(value: string, items: string[], setter: (value: string[]) => void) {
    setter(items.includes(value) ? items.filter((item) => item !== value) : [...items, value])
  }

  function validateProfile() {
    if (!form.first_name.trim()) {
      toast.error('First name is required.')
      return false
    }

    if (!form.last_name.trim()) {
      toast.error('Last name is required.')
      return false
    }

    if (!form.date_of_birth) {
      toast.error('Date of birth is required.')
      return false
    }

    if (!form.country_of_origin) {
      toast.error('Country of origin is required.')
      return false
    }

    if (!form.current_country) {
      toast.error('Country of residence is required.')
      return false
    }

    if (!form.city.trim()) {
      toast.error('City is required.')
      return false
    }

    if (!form.profession.trim()) {
      toast.error('Profession is required.')
      return false
    }

    if (form.preferred_min_age < 18) {
      toast.error('Minimum preferred age must be at least 18.')
      return false
    }

    if (form.preferred_max_age < form.preferred_min_age) {
      toast.error('Maximum preferred age must be greater than or equal to minimum age.')
      return false
    }

    return true
  }

  async function saveProfile() {
    if (!validateProfile() || !mountedRef.current) {
      return
    }

    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      if (mountedRef.current) {
        setLoading(false)
      }
      toast.error('Session expired. Please log in again.')
      router.push('/login')
      return
    }

    let avatarUrl: string | null = null
    const pendingAvatar = avatarPreview || sessionStorage.getItem('homeheart.pendingAvatar')

    if (pendingAvatar) {
      try {
        const formData = new FormData()

        if (avatarFile) {
          formData.append('file', avatarFile)
        } else {
          const response = await fetch(pendingAvatar)
          const blob = await response.blob()
          const inferredType = blob.type || 'image/png'
          const extension = inferredType.split('/')[1] || 'png'
          formData.append('file', new File([blob], `avatar.${extension}`, { type: inferredType }))
        }

        const uploadResponse = await fetch('/api/profile/avatar', {
          method: 'POST',
          body: formData,
        })

        const uploadPayload = await uploadResponse.json()
        if (!uploadResponse.ok || !uploadPayload.avatar_url) {
          throw new Error(uploadPayload.error || 'Avatar upload failed.')
        }

        avatarUrl = uploadPayload.avatar_url
        sessionStorage.removeItem('homeheart.pendingAvatar')
      } catch (error) {
        if (mountedRef.current) {
          setLoading(false)
        }
        toast.error(error instanceof Error ? error.message : 'Unable to upload profile picture.')
        return
      }
    }

    const { error } = await supabase.from('profiles').upsert({
      user_id: user.id,
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      date_of_birth: form.date_of_birth,
      gender: form.gender as 'male' | 'female',
      country_of_origin: form.country_of_origin,
      current_country: form.current_country,
      city: form.city.trim(),
      profession: form.profession.trim(),
      bio: form.bio.trim() || null,
      avatar_url: avatarUrl,
      languages,
      interests,
      verification_status: 'pending',
      is_visible: false,
      preferred_min_age: form.preferred_min_age,
      preferred_max_age: form.preferred_max_age,
    })

    if (mountedRef.current) {
      setLoading(false)
    }
    if (error) {
      toast.error(error.message)
      return
    }

    if (mountedRef.current) {
      setStep(2)
    }
  }

  async function handleDocUpload(file: File) {
    if (!mountedRef.current) return
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      if (mountedRef.current) {
        setLoading(false)
      }
      toast.error('Please sign in again before uploading your verification photo.')
      router.push('/login')
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('document_type', documentType)
    formData.append('issuing_country', form.country_of_origin)

    const response = await fetch('/api/verification', {
      method: 'POST',
      body: formData,
    })

    const payload = await response.json()

    if (mountedRef.current) {
      setLoading(false)
    }
    if (!response.ok) {
      toast.error(payload.error || 'Upload failed. Please try again.')
      return
    }

    if (mountedRef.current) {
      setDocUploaded(true)
    }
    toast.success('Verification selfie submitted for review.')
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <div className="max-w-sm mx-auto px-5 py-8 animate-fadeUp">
        <div style={{ marginBottom: '1.75rem' }}>
          <p className="section-label">HomeHeart onboarding</p>
          <h2 className="section-title">{step === 1 ? 'Create your profile' : 'Verify your identity'}</h2>
        </div>

        {step === 1 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <input className="input" placeholder="First name" value={form.first_name} onChange={(e) => updateField('first_name', e.target.value)} />
              <input className="input" placeholder="Last name" value={form.last_name} onChange={(e) => updateField('last_name', e.target.value)} />
            </div>

            <div>
              <p className="input-label">Profile picture</p>
              <input
                ref={avatarRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  setAvatarFile(file)
                  if (!file) {
                    return
                  }
                  const reader = new FileReader()
                  reader.onload = () => {
                    if (!mountedRef.current) return
                    const dataUrl = String(reader.result)
                    setAvatarPreview(dataUrl)
                    sessionStorage.setItem('homeheart.pendingAvatar', dataUrl)
                  }
                  reader.readAsDataURL(file)
                }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => avatarRef.current?.click()}>
                  Choose profile picture
                </button>
                {avatarPreview && (
                  <img src={avatarPreview} alt="Profile preview" style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }} />
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <select className="input" value={form.gender} onChange={(e) => updateField('gender', e.target.value)}>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
              <input className="input" type="date" value={form.date_of_birth} onChange={(e) => updateField('date_of_birth', e.target.value)} required />
            </div>

            <select className="input" value={form.country_of_origin} onChange={(e) => updateField('country_of_origin', e.target.value)}>
              <option value="">Country of origin</option>
              {AFRICAN_COUNTRIES.map((country) => <option key={country}>{country}</option>)}
            </select>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <select className="input" value={form.current_country} onChange={(e) => updateField('current_country', e.target.value)}>
                <option value="">Country of residence</option>
                {DIASPORA_COUNTRIES.map((country) => <option key={country}>{country}</option>)}
              </select>
              <input className="input" placeholder="City" value={form.city} onChange={(e) => updateField('city', e.target.value)} />
            </div>

            <input className="input" placeholder="Profession" value={form.profession} onChange={(e) => updateField('profession', e.target.value)} />
            <textarea className="input" rows={3} placeholder="Bio" value={form.bio} onChange={(e) => updateField('bio', e.target.value)} style={{ resize: 'none' }} />

            <div>
              <p className="input-label">Languages</p>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {LANGUAGES.map((language) => (
                  <button key={language} type="button" className="btn btn-ghost btn-sm" onClick={() => toggleItem(language, languages, setLanguages)}>
                    {language}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="input-label">Interests</p>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {INTERESTS.map((interest) => (
                  <button key={interest} type="button" className="btn btn-ghost btn-sm" onClick={() => toggleItem(interest, interests, setInterests)}>
                    {interest}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <input className="input" type="number" value={form.preferred_min_age} onChange={(e) => updateField('preferred_min_age', Number(e.target.value))} />
              <input className="input" type="number" value={form.preferred_max_age} onChange={(e) => updateField('preferred_max_age', Number(e.target.value))} />
            </div>

            <button className="btn btn-primary btn-full" onClick={() => void saveProfile()} disabled={loading}>
              {loading ? 'Saving…' : 'Continue'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p style={{ fontSize: '0.78rem', color: 'var(--text2)', lineHeight: 1.7 }}>
              For security, take a clear selfie while holding your passport or national ID next to your face. You can still browse suggested matches while your verification photo and membership are being reviewed.
            </p>

            <select className="input" value={documentType} onChange={(e) => setDocumentType(e.target.value as 'passport' | 'national_id')}>
              <option value="passport">I am holding a passport</option>
              <option value="national_id">I am holding a national ID</option>
            </select>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void handleDocUpload(file)
              }}
            />

            <button className="btn btn-ghost btn-full" onClick={() => fileRef.current?.click()} disabled={loading}>
              {loading ? 'Uploading…' : docUploaded ? 'Uploaded' : 'Upload selfie with ID'}
            </button>

            <button className="btn btn-primary btn-full" onClick={() => router.push('/discover')} disabled={!docUploaded}>
              Enter HomeHeart
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
