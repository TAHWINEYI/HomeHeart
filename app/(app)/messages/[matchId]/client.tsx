'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatRelativeTime, getInitials } from '@/lib/utils'
import toast from 'react-hot-toast'

const FREE_MESSAGE_LIMIT = 3

interface Message {
  id: string
  match_id: string
  sender_id: string
  content: string
  image_url?: string | null
  is_read: boolean
  sent_at: string
}

interface Profile {
  first_name: string
  last_name: string
  city: string
  country_of_origin: string
  avatar_url: string | null
}

interface Props {
  matchId: string
  userId: string
  otherProfile: Profile
  initialMessages: Message[]
  canMessageFreely: boolean
  sentMessageCount: number
  referenceNow: string
}

const ICEBREAKERS = [
  "What's your favourite thing about your home country?",
  'What brought you to where you live now?',
  "What's a tradition from back home you still keep?",
  'If you could visit anywhere in Africa right now, where would you go?',
]

export default function ChatClient({
  matchId,
  userId,
  otherProfile,
  initialMessages,
  canMessageFreely,
  sentMessageCount,
  referenceNow,
}: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [localSentCount, setLocalSentCount] = useState(sentMessageCount)
  const [showUpgradeModal, setShowUpgradeModal] = useState(
    !canMessageFreely && sentMessageCount >= FREE_MESSAGE_LIMIT
  )
  const [unreadCount, setUnreadCount] = useState(0)
  const [isAtBottom, setIsAtBottom] = useState(true)

  const bottomRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const initials = getInitials(otherProfile.first_name, otherProfile.last_name)

  const markConversationRead = useCallback(async () => {
    await fetch('/api/messages/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId }),
    }).catch(() => {})
  }, [matchId])

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior })
    setUnreadCount(0)
    void markConversationRead()
  }, [markConversationRead])

  // Initial scroll to bottom
  useEffect(() => {
    scrollToBottom('instant' as ScrollBehavior)
  }, [])

  useEffect(() => {
    void markConversationRead()
  }, [markConversationRead])

  // Track whether user is at the bottom
  useEffect(() => {
    const container = scrollContainerRef.current
    if (!container) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container
      const atBottom = scrollHeight - scrollTop - clientHeight < 60
      setIsAtBottom(atBottom)
      if (atBottom) setUnreadCount(0)
    }

    container.addEventListener('scroll', handleScroll, { passive: true })
    return () => container.removeEventListener('scroll', handleScroll)
  }, [])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel(`chat:${matchId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `match_id=eq.${matchId}` },
        (payload: { new: Message }) => {
          const newMsg = payload.new as Message
          if (newMsg.sender_id === userId) return

          setMessages((prev) => {
            if (prev.find((m) => m.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })

          // Mark as read immediately if at bottom, otherwise increment badge
          if (isAtBottom) {
            void markConversationRead()
          } else {
            setUnreadCount((prev) => prev + 1)
          }
        },
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [isAtBottom, markConversationRead, matchId, supabase, userId])

  // Auto-scroll only if user is already at bottom
  useEffect(() => {
    if (isAtBottom) {
      scrollToBottom()
    }
  }, [messages, isAtBottom, scrollToBottom])

  function canSendMessage() {
    if (canMessageFreely) return true
    return localSentCount < FREE_MESSAGE_LIMIT
  }

  function promptUpgrade() {
    setShowUpgradeModal(true)
  }

  async function sendMessage() {
    const content = input.trim()
    if (!content || sending || uploading) return

    if (!canSendMessage()) {
      promptUpgrade()
      return
    }

    setInput('')
    setSending(true)

    const tempId = `temp-${Date.now()}`
    const tempMsg: Message = {
      id: tempId,
      match_id: matchId,
      sender_id: userId,
      content,
      image_url: null,
      is_read: false,
      sent_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempMsg])

    const response = await fetch('/api/messages/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchId, content }),
    })
    const payload = await response.json().catch(() => null)

    setSending(false)

    if (!response.ok || !payload?.message) {
      toast.error(payload?.error || 'Failed to send message')
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
      setInput(content)
    } else {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? payload.message : m)))
      if (!canMessageFreely) {
        const newCount = localSentCount + 1
        setLocalSentCount(newCount)
        if (newCount >= FREE_MESSAGE_LIMIT) {
          setShowUpgradeModal(true)
        }
      }
    }
  }

  async function handleImageUpload(file: File) {
    if (sending || uploading) return

    if (!canSendMessage()) {
      promptUpgrade()
      return
    }

    setUploading(true)
    const tempId = `temp-image-${Date.now()}`
    const tempImageUrl = URL.createObjectURL(file)

    const tempMsg: Message = {
      id: tempId,
      match_id: matchId,
      sender_id: userId,
      content: '',
      image_url: tempImageUrl,
      is_read: false,
      sent_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempMsg])

    try {
      const formData = new FormData()
      formData.append('file', file)

      const uploadResponse = await fetch('/api/messages/upload', { method: 'POST', body: formData })
      const uploadPayload = await uploadResponse.json()

      if (!uploadResponse.ok || !uploadPayload.image_url) {
        throw new Error(uploadPayload.error || 'Image upload failed.')
      }

      const sendResponse = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, content: '', imageUrl: uploadPayload.image_url }),
      })
      const sendPayload = await sendResponse.json().catch(() => null)

      if (!sendResponse.ok || !sendPayload?.message) {
        throw new Error(sendPayload?.error || 'Failed to send image.')
      }

      if (sendPayload.message) {
        setMessages((prev) => prev.map((m) => (m.id === tempId ? sendPayload.message : m)))
      }

      if (!canMessageFreely) {
        const newCount = localSentCount + 1
        setLocalSentCount(newCount)
        if (newCount >= FREE_MESSAGE_LIMIT) {
          setShowUpgradeModal(true)
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send image')
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
    } finally {
      URL.revokeObjectURL(tempImageUrl)
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendMessage()
    }
  }

  const trialUsed = !canMessageFreely && localSentCount >= FREE_MESSAGE_LIMIT
  const trialRemaining = FREE_MESSAGE_LIMIT - localSentCount

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          padding: '0.9rem 1.25rem',
          borderBottom: '1px solid rgba(200,169,110,0.1)',
          flexShrink: 0,
        }}
      >
        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => router.back()} style={{ fontSize: '1rem' }}>
          {'<-'}
        </button>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            flexShrink: 0,
            background: 'linear-gradient(135deg, #c8a96e, #8b6e3a)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-cormorant)',
            fontSize: '0.9rem',
            color: 'var(--bg)',
          }}
        >
          {initials}
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: '0.88rem', fontWeight: 500 }}>
            {otherProfile.first_name} {otherProfile.last_name}
          </p>
          <p style={{ fontSize: '0.62rem', color: 'var(--purple-bright)' }}>
            {otherProfile.country_of_origin} {'->'} {otherProfile.city}
          </p>
        </div>
      </div>

      {/* Trial banner */}
      {!canMessageFreely && (
        <div className="card" style={{ margin: '1rem 1.25rem 0', padding: '0.75rem 1rem' }}>
          <p style={{ color: 'var(--text2)', lineHeight: 1.6, fontSize: '0.78rem' }}>
            {trialUsed
              ? 'You have used all 3 free messages in this conversation. Subscribe to keep chatting.'
              : `You have ${trialRemaining} free message${trialRemaining === 1 ? '' : 's'} remaining in this conversation.`}
          </p>
        </div>
      )}

      {/* Messages */}
      <div
        ref={scrollContainerRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1rem 1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
          position: 'relative',
        }}
      >
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <p style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.2rem', fontWeight: 300, color: 'var(--text2)', marginBottom: '0.5rem' }}>
              Start the conversation
            </p>
            <p style={{ fontSize: '0.7rem', color: 'var(--text3)', marginBottom: '1.25rem' }}>
              Need inspiration? Try one of these:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {ICEBREAKERS.map((icebreaker) => (
                <button
                  key={icebreaker}
                  onClick={() => setInput(icebreaker)}
                  style={{
                    background: 'var(--purple-dim)',
                    border: '1px solid var(--purple-border)',
                    borderRadius: '8px',
                    padding: '0.6rem 0.85rem',
                    fontSize: '0.72rem',
                    color: 'var(--text2)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {icebreaker}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, index) => {
          const isMe = msg.sender_id === userId
          const showTime = index === messages.length - 1 || messages[index + 1]?.sender_id !== msg.sender_id

          return (
            <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
              <div
                style={{
                  maxWidth: '72%',
                  padding: '0.65rem 0.95rem',
                  borderRadius: '12px',
                  fontSize: '0.82rem',
                  lineHeight: 1.6,
                  background: isMe ? 'var(--purple-dim)' : 'var(--bg3)',
                  border: `1px solid ${isMe ? 'var(--purple-border)' : 'rgba(255,255,255,0.06)'}`,
                  borderBottomRightRadius: isMe ? '3px' : '12px',
                  borderBottomLeftRadius: isMe ? '12px' : '3px',
                  opacity: msg.id.startsWith('temp-') ? 0.7 : 1,
                }}
              >
                {msg.image_url && (
                  <img
                    src={msg.image_url}
                    alt="Shared in chat"
                    style={{
                      width: '100%',
                      maxWidth: '260px',
                      borderRadius: '10px',
                      display: 'block',
                      marginBottom: msg.content ? '0.55rem' : 0,
                    }}
                  />
                )}
                {msg.content && <span>{msg.content}</span>}
              </div>
              {showTime && (
                <p style={{ fontSize: '0.58rem', color: 'var(--text3)', marginTop: '3px' }}>
                  {formatRelativeTime(msg.sent_at, referenceNow)}
                  {isMe && msg.is_read && <span style={{ marginLeft: '4px', color: 'var(--purple-bright)' }}>read</span>}
                </p>
              )}
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {/* Unread badge */}
      {unreadCount > 0 && !isAtBottom && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '-0.5rem', position: 'relative', zIndex: 10 }}>
          <button
            onClick={() => scrollToBottom()}
            style={{
              background: 'var(--purple-bright)',
              color: '#fff',
              border: 'none',
              borderRadius: '999px',
              padding: '0.4rem 1rem',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 12px rgba(0,0,0,0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <span
              style={{
                background: '#fff',
                color: 'var(--purple-bright)',
                borderRadius: '50%',
                width: '18px',
                height: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.65rem',
                fontWeight: 700,
              }}
            >
              {unreadCount}
            </span>
            new message{unreadCount > 1 ? 's' : ''} ↓
          </button>
        </div>
      )}

      {/* Input bar */}
      <div
        style={{
          padding: '0.85rem 1.25rem',
          borderTop: '1px solid rgba(200,169,110,0.1)',
          display: 'flex',
          gap: '0.75rem',
          alignItems: 'flex-end',
          flexShrink: 0,
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleImageUpload(file)
          }}
        />
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => {
            if (!canSendMessage()) { promptUpgrade(); return }
            fileInputRef.current?.click()
          }}
          disabled={sending || uploading}
          style={{ flexShrink: 0, height: '42px', padding: '0 0.95rem' }}
        >
          {uploading ? 'Uploading...' : 'Photo'}
        </button>
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={trialUsed ? 'Subscribe to keep chatting' : 'Write a message...'}
          rows={1}
          disabled={trialUsed}
          style={{
            flex: 1,
            background: 'var(--bg3)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '10px',
            padding: '0.65rem 0.9rem',
            fontFamily: 'var(--font-space)',
            fontSize: '0.82rem',
            color: 'var(--text)',
            outline: 'none',
            resize: 'none',
            transition: 'border-color 0.15s',
            minHeight: '42px',
            maxHeight: '120px',
            opacity: trialUsed ? 0.5 : 1,
            cursor: trialUsed ? 'not-allowed' : 'text',
          }}
          onFocus={(e) => (e.target.style.borderColor = 'var(--purple-border)')}
          onBlur={(e) => (e.target.style.borderColor = 'rgba(255,255,255,0.08)')}
        />
        <button
          className="btn btn-primary btn-sm"
          onClick={() => trialUsed ? promptUpgrade() : void sendMessage()}
          disabled={(!trialUsed && (!input.trim() || sending || uploading))}
          style={{ flexShrink: 0, height: '42px', padding: '0 1.1rem' }}
        >
          {sending ? '...' : trialUsed ? 'Subscribe' : 'Send'}
        </button>
      </div>

      {/* Upgrade modal */}
      {showUpgradeModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.78)',
            zIndex: 320,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowUpgradeModal(false) }}
        >
          <div className="card card-glow" style={{ width: '100%', maxWidth: '420px' }}>
            <p className="section-label">Subscription required</p>
            <h3 style={{ fontFamily: 'var(--font-cormorant)', fontSize: '1.65rem', fontWeight: 400, marginTop: '0.5rem' }}>
              Subscribe to keep chatting
            </h3>
            <p style={{ marginTop: '0.85rem', color: 'var(--text2)', lineHeight: 1.7 }}>
              You have used all {FREE_MESSAGE_LIMIT} free messages in this conversation. Upgrade to send unlimited text and photo messages.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.2rem', flexWrap: 'wrap' }}>
              <Link href="/subscribe" className="btn btn-primary">
                View plans
              </Link>
              <button className="btn btn-ghost" onClick={() => setShowUpgradeModal(false)}>
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
