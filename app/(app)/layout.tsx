'use client'

import { useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'

const SIDE_NAV = [
  { href: '/profile', label: 'Profile' },
  { href: '/discover', label: 'Discover Matches' },
  { href: '/followers', label: 'Followers' },
  { href: '/following', label: 'Following' },
  { href: '/messages', label: 'Chats' },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const supabase = createClient()

  const [userLabel, setUserLabel] = useState('Member')
  const [avatarLabel, setAvatarLabel] = useState('HH')
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [pendingFollowCount, setPendingFollowCount] = useState(0)
  const [unreadMessageCount, setUnreadMessageCount] = useState(0)

  useEffect(() => {
    async function hydrate() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const [profileRes, subscriptionRes, followingRes, followerRes] = await Promise.all([
        supabase.from('profiles').select('first_name, last_name, role').eq('user_id', user.id).single(),
        supabase.from('subscriptions').select('status').eq('user_id', user.id).single(),
        supabase.from('follows').select('following_user_id').eq('user_id', user.id),
        supabase.from('follows').select('user_id').eq('following_user_id', user.id),
      ])

      if (profileRes.data?.first_name) {
        const fullName = `${profileRes.data.first_name} ${profileRes.data.last_name ?? ''}`.trim()
        setUserLabel(fullName)
        const initials = `${profileRes.data.first_name[0] ?? 'H'}${profileRes.data.last_name?.[0] ?? 'H'}`.toUpperCase()
        setAvatarLabel(initials)
        setIsAdmin(profileRes.data.role === 'admin')
      }

      if (subscriptionRes.data?.status === 'active' || subscriptionRes.data?.status === 'trialing') {
        setIsSubscribed(true)
      }

      const followingIds = new Set((followingRes.data ?? []).map((row: any) => row.following_user_id))
      const pendingCount = (followerRes.data ?? []).filter((row: any) => !followingIds.has(row.user_id)).length
      setPendingFollowCount(pendingCount)

      const unreadRes = await fetch('/api/messages/unread-count')
      if (unreadRes.ok) {
        const payload = await unreadRes.json()
        setUnreadMessageCount(payload.count ?? 0)
      }
    }

    void hydrate()
    const intervalId = window.setInterval(() => {
      void hydrate()
    }, 15000)

    return () => window.clearInterval(intervalId)
  }, [supabase, pathname])

  const navItems = useMemo(
    () => (isAdmin ? [...SIDE_NAV, { href: '/admin', label: 'Admin Panel' }] : SIDE_NAV),
    [isAdmin],
  )

  async function signOutToHome() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => void signOutToHome()}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
          >
            <span className="brand-mark" style={{ overflow: 'hidden', padding: 0 }}>
              <Image src="/home-heart-logo.svg" alt="HomeHeart" width={98} height={98} />
            </span>
            <div style={{ textAlign: 'left' }}>
              <strong>HomeHeart</strong>
              <span>Rooted in culture, ready for love.</span>
            </div>
          </button>
        </div>

        <nav className="topbar-center">
          <Link href="/discover">Discover</Link>
          <Link href="/followers" className="nav-pill">
            Followers
            {pendingFollowCount > 0 && <span className="nav-badge">{pendingFollowCount}</span>}
          </Link>
          <Link href="/messages" className="nav-pill">
            Inbox
            {unreadMessageCount > 0 && <span className="nav-badge">{unreadMessageCount}</span>}
          </Link>
          {!isSubscribed && <Link className="btn btn-primary btn-sm" href="/subscribe">Subscribe</Link>}
        </nav>

        <div className="topbar-right">
          <div className="user-chip">
            <span className="avatar-pill">{avatarLabel}</span>
            <div>
              <strong>{userLabel}</strong>
              <span>Logged in</span>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => void signOutToHome()}>Sign out</button>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href)
            return (
              <Link key={item.href} href={item.href} className={active ? 'sidebar-link active' : 'sidebar-link'}>
                {item.label}
                {item.href === '/followers' && pendingFollowCount > 0 && <span className="nav-badge">{pendingFollowCount}</span>}
                {item.href === '/messages' && unreadMessageCount > 0 && <span className="nav-badge">{unreadMessageCount}</span>}
              </Link>
            )
          })}
        </aside>

        <section className="content-panel">{children}</section>
      </div>

      <footer className="site-footer">
        <div>
          <strong>HomeHeart</strong>
          <p>Intentional matching for Africans in the diaspora.</p>
          <p style={{ marginTop: '0.3rem' }}>Enquiries: enquiries@homeheart.com</p>
        </div>
        <div className="footer-links">
          <Link href="/about">About</Link>
          <Link href="/terms">Terms & Conditions</Link>
          <Link href="/privacy">Privacy Policy</Link>
        </div>
        <span>© 2026 HomeHeart. All rights reserved.</span>
      </footer>
    </div>
  )
}
