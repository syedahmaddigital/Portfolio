import { useEffect } from 'react'
import { pauseScroll, resumeScroll } from '../../lib/scroll.js'

let activeModalLocks = 0

function acquireScrollLock() {
  activeModalLocks += 1
  if (activeModalLocks === 1 && typeof document !== 'undefined') {
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    pauseScroll()
  }
}

function releaseScrollLock() {
  activeModalLocks = Math.max(0, activeModalLocks - 1)
  if (activeModalLocks === 0 && typeof document !== 'undefined') {
    document.documentElement.style.overflow = ''
    document.body.style.overflow = ''
    resumeScroll()
  }
}

export function useModalLock(open, onClose) {
  useEffect(() => {
    if (!open) return undefined
    acquireScrollLock()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      releaseScrollLock()
    }
  }, [open, onClose])
}
