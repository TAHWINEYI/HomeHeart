import Link from 'next/link'
import Image from 'next/image'
import HomeLogoutGate from './HomeLogoutGate'

const pillars = [
  {
    title: 'Intentional matching',
    body: 'Meet people through culturally grounded profile matching built around place of origin, residence, city, and age compatibility.',
  },
  {
    title: 'Trusted connections',
    body: 'Verification, approval workflows, and thoughtful community guardrails help make HomeHeart feel safer and more serious.',
  },
  {
    title: 'Meaningful conversations',
    body: 'Once connections are mutual, chat opens for real conversations with text and images in a polished, app-like experience.',
  },
]

export default function HomePage() {
  return (
    <main className="landing-shell">
      <HomeLogoutGate />
      <header className="topbar landing-topbar" style={{ marginBottom: '1rem', borderRadius: '24px', border: '1px solid var(--purple-border)' }}>
        <div className="topbar-left">
          <div className="brand-lockup">
            <span className="brand-mark" style={{ overflow: 'hidden', padding: 0 }}>
              <Image src="/home-heart-logo.svg" alt="HomeHeart" width={96} height={96} />
            </span>
            <div>
              <strong>HomeHeart</strong>
              <span>Rooted in culture, ready for love.</span>
            </div>
          </div>
        </div>
        <nav className="topbar-center">
          <Link href="/about">About</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
        <div className="topbar-right">
          <Link href="/login">Login</Link>
          <Link href="/register" className="btn btn-primary btn-sm">Register</Link>
        </div>
      </header>

      <section className="hero-panel hero-panel-homeheart">
        <div className="hero-copy animate-fadeUp">
          <p className="eyebrow">HomeHeart</p>
          <h1 className="hero-title-compact">Modern, intentional dating for Africans in the diaspora</h1>
          <p className="hero-text">
            Discover meaningful relationships with people who share your cultural background, city, country of residence,
            and long-term intentions. HomeHeart is built for serious connection, not endless swiping.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/register">
              Create account
            </Link>
            <Link className="btn btn-ghost" href="/login">
              Sign in
            </Link>
          </div>
        </div>

        <div className="hero-card animate-fadeUp hero-media-card">
          <div className="hero-image-wrap hero-image-wrap-tall">
            <Image
              src="/homeheart-wedding.avif"
              alt="Elegant wedding couple"
              fill
              priority
              className="hero-couple-image"
              sizes="(max-width: 920px) 100vw, 44vw"
            />
            <div className="hero-image-overlay" />
            <div className="hero-image-caption hero-image-caption-soft">
              HomeHeart helps Africans in the diaspora find serious, elegant, and intentional love.
            </div>
          </div>
        </div>
      </section>

      <section className="pillar-grid">
        {pillars.map((pillar) => (
          <article key={pillar.title} className="card card-glow">
            <p className="section-label">{pillar.title}</p>
            <p className="pillar-body">{pillar.body}</p>
          </article>
        ))}
      </section>

      <footer className="card" style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <strong>HomeHeart enquiries</strong>
          <p style={{ color: 'var(--text2)', marginTop: '0.35rem' }}>Email us at enquiries@homeheart.com</p>
        </div>
        <div style={{ color: 'var(--text2)' }}>About · Terms · Privacy</div>
      </footer>
    </main>
  )
}
