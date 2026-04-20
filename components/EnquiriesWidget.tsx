'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'

const ENQUIRIES_EMAIL = 'enquiries@homeheart.com'

export default function EnquiriesWidget() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  function submit() {
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please complete all enquiry fields.')
      return
    }

    const subject = encodeURIComponent(`HomeHeart enquiry from ${name.trim()}`)
    const body = encodeURIComponent(
      `Name: ${name.trim()}\nEmail: ${email.trim()}\n\nMessage:\n${message.trim()}`
    )

    window.open(`mailto:${ENQUIRIES_EMAIL}?subject=${subject}&body=${body}`, '_self')
    setOpen(false)
    setMessage('')
    toast.success('Your email app is opening for this enquiry.')
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(ENQUIRIES_EMAIL)
      toast.success('Enquiries email copied.')
    } catch {
      toast.error('Unable to copy the enquiries email right now.')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-primary"
        style={{
          position: 'fixed',
          right: '1.1rem',
          bottom: '1.1rem',
          zIndex: 9999,
          boxShadow: '0 14px 35px rgba(0,0,0,0.28)',
        }}
      >
        Enquiries
      </button>

      {open && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 260,
            background: 'rgba(6, 3, 16, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div className="card card-glow" style={{ width: '100%', maxWidth: '440px' }}>
            <p className="section-label">Enquiries</p>
            <h3 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.8rem', marginTop: '0.4rem' }}>
              Contact HomeHeart
            </h3>
            <p style={{ color: 'var(--text2)', lineHeight: 1.7, marginTop: '0.75rem' }}>
              Send your enquiry to {ENQUIRIES_EMAIL}.
            </p>
            <div style={{ display: 'grid', gap: '0.85rem', marginTop: '1rem' }}>
              <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
              <input className="input" placeholder="Your email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <textarea
                className="input"
                rows={5}
                placeholder="How can we help?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={submit}>Send enquiry</button>
              <button className="btn btn-ghost" onClick={() => void copyEmail()}>Copy email</button>
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
