'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

const PLANS = [
  {
    key: 'weekday_monthly',
    label: 'Weekly',
    price: 'USD $10',
    period: '/week',
    features: ['Full profile browsing', 'Subscriber-only photo access', 'Unlimited chat while active'],
  },
  {
    key: 'weekend_monthly',
    label: 'Monthly',
    price: 'USD $35',
    period: '/month',
    features: ['Best-value full access', 'See member profile photos', 'Unlimited weekly and monthly messaging'],
  },
] as const

export default function SubscribePage() {
  const router = useRouter()
  const [selectedPlan, setSelectedPlan] = useState<'weekday_monthly' | 'weekend_monthly'>('weekday_monthly')
  const [loading, setLoading] = useState(false)

  async function startCheckout() {
    setLoading(true)
    try {
      const res = await fetch('/api/subscriptions/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: selectedPlan }),
      })
      const payload = await res.json()

      if (!res.ok) {
        toast.error(payload.error || 'Unable to start subscription checkout.')
        return
      }

      if (!payload.url) {
        toast.error('Stripe checkout link was not returned.')
        return
      }

      window.location.href = payload.url
    } catch {
      toast.error('Checkout failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: '1.25rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <p className="section-label">Subscription</p>
        <h2 className="section-title">Choose your plan</h2>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <p style={{ color: 'var(--text2)', lineHeight: 1.7 }}>
          Every new member gets the first 7 days free. After that, choose the plan that keeps your matches and conversations open.
        </p>
      </div>

      <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.25rem' }}>
        {PLANS.map((plan) => (
          <button
            key={plan.key}
            type="button"
            className="card"
            onClick={() => setSelectedPlan(plan.key)}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
              borderColor: selectedPlan === plan.key ? 'var(--purple)' : 'var(--purple-border)',
            }}
          >
            <p className="section-label">{plan.label}</p>
            <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: '2rem', marginTop: '0.45rem' }}>
              {plan.price}
              <span style={{ fontSize: '0.9rem', color: 'var(--text2)' }}>{plan.period}</span>
            </p>
            <div style={{ marginTop: '0.85rem', display: 'grid', gap: '0.35rem' }}>
              {plan.features.map((feature) => (
                <span key={feature} style={{ color: 'var(--text2)', fontSize: '0.78rem' }}>
                  {feature}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => void startCheckout()} disabled={loading}>
          {loading ? 'Redirecting...' : 'Continue to checkout'}
        </button>
        <button className="btn btn-ghost" onClick={() => router.back()}>
          Back
        </button>
      </div>
    </div>
  )
}
