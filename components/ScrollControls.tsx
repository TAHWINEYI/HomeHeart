'use client'

export default function ScrollControls() {
  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function scrollToBottom() {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  }

  return (
    <div style={{ position: 'fixed', left: '1rem', bottom: '1rem', zIndex: 9998, display: 'grid', gap: '0.45rem' }}>
      <button className="btn btn-ghost btn-sm" onClick={scrollToTop}>Top</button>
      <button className="btn btn-ghost btn-sm" onClick={scrollToBottom}>Bottom</button>
    </div>
  )
}
