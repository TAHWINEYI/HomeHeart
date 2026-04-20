import type { Metadata } from 'next'
import { Toaster } from 'react-hot-toast'
import './globals.css'
import EnquiriesWidget from '@/components/EnquiriesWidget'
import ScrollControls from '@/components/ScrollControls'

export const metadata: Metadata = {
  title: 'HomeHeart | Diaspora Dating',
  description: 'A beautifully intentional dating platform for Africans in the diaspora.',
  openGraph: {
    title: 'HomeHeart',
    description: 'Authentic, secure, diaspora-first matchmaking.',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <EnquiriesWidget />
        <ScrollControls />
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: {
              background: '#20172d',
              color: '#f4effb',
              border: '1px solid rgba(183, 146, 255, 0.25)',
              fontFamily: 'var(--font-space)',
              fontSize: '13px',
            },
            success: { iconTheme: { primary: '#53c9a5', secondary: '#20172d' } },
            error: { iconTheme: { primary: '#ff6d8b', secondary: '#20172d' } },
          }}
        />
      </body>
    </html>
  )
}
