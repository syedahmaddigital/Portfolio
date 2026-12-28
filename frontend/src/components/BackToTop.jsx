import { useEffect, useState } from 'react'
import { scrollToId } from '../lib/scroll.js'

export default function BackToTop({ hidden = false }) {
  const [visible, setVisible] = useState(false)
  const [footerLegalVisible, setFooterLegalVisible] = useState(false)

  useEffect(() => {
    let rafId = 0
    let lastVisible = false
    let lastFooterVisible = false

    const isLegalNearBottom = () => {
      const legalEl = document.getElementById('footer-legal-nav')
      if (!legalEl) return false
      const rect = legalEl.getBoundingClientRect()
      const vh = window.innerHeight || 800
      // Hide floating button whenever the footer legal bar enters the viewport
      return rect.top < vh + 16 && rect.bottom > 0
    }

    const update = () => {
      rafId = 0
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0
      const nextVisible = scrollTop > 360
      if (nextVisible !== lastVisible) {
        lastVisible = nextVisible
        setVisible(nextVisible)
      }
      const nextFooterVisible = isLegalNearBottom()
      if (nextFooterVisible !== lastFooterVisible) {
        lastFooterVisible = nextFooterVisible
        setFooterLegalVisible(nextFooterVisible)
      }
    }

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    // IntersectionObserver prevents overlap whenever footer legal links become visible
    let observer = null
    const legalEl = document.getElementById('footer-legal-nav')
    if (legalEl && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const intersecting = entries.some((entry) => entry.isIntersecting)
          lastFooterVisible = intersecting
          setFooterLegalVisible(intersecting)
        },
        { rootMargin: '0px 0px 24px 0px', threshold: 0.01 },
      )
      observer.observe(legalEl)
    }

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
      if (observer) observer.disconnect()
    }
  }, [])

  const show = visible && !hidden && !footerLegalVisible

  return (
    <button
      type="button"
      onClick={() => scrollToId('hero')}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
      className={`group fixed right-4 z-40 grid h-11 w-11 place-content-center rounded-[10px] border border-line-strong bg-surface text-foreground transition-[opacity,transform,border-color,color] duration-200 hover:border-foreground hover:text-accent-text sm:right-6 ${
        show
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <svg
        className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 13V3.5" />
        <path d="M4 7.5 8 3.5l4 4" />
      </svg>
    </button>
  )
}
