import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

function MenuIcon({ type, className = 'h-3.5 w-3.5 shrink-0' }) {
  switch (type) {
    case 'view':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6.5 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3" />
          <path d="M9.5 2.5h4v4M13.5 2.5 7 9" />
        </svg>
      )
    case 'edit':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11.3 2.5a1.5 1.5 0 0 1 2.2 2.1L5.8 12.3l-3.1.8.8-3.1 7.8-7.5Z" />
        </svg>
      )
    case 'preview':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8Z" />
          <circle cx="8" cy="8" r="1.8" />
        </svg>
      )
    case 'duplicate':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
          <path d="M10.5 5.5V3.8a1.3 1.3 0 0 0-1.3-1.3H3.8a1.3 1.3 0 0 0-1.3 1.3v5.4a1.3 1.3 0 0 0 1.3 1.3h1.7" />
        </svg>
      )
    case 'publish':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="8" cy="8" r="5.8" />
          <path d="M2.5 8h11M8 2.2a9 9 0 0 1 0 11.6M8 2.2a9 9 0 0 0 0 11.6" />
        </svg>
      )
    case 'home':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m2.5 7.5 5.5-4.7 5.5 4.7" />
          <path d="M4.2 6.8v6a.8.8 0 0 0 .8.8h6a.8.8 0 0 0 .8-.8v-6" />
        </svg>
      )
    case 'hero':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3.2" width="12" height="9.6" rx="1.6" />
          <path d="M5.5 10h5" />
        </svg>
      )
    case 'archive':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2.8" width="12" height="3" rx="0.8" />
          <path d="M3.2 5.8v6.4a1 1 0 0 0 1 1h7.6a1 1 0 0 0 1-1V5.8M6.5 8.8h3" />
        </svg>
      )
    case 'delete':
      return (
        <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.8 4.5h10.4M6 4.5V3.1a.6.6 0 0 1 .6-.6h2.8a.6.6 0 0 1 .6.6v1.4" />
          <path d="M4.2 4.5 5 13a1 1 0 0 0 1 .9h4a1 1 0 0 0 1-.9l.8-8.5" />
        </svg>
      )
    default:
      return null
  }
}

export default function ProjectActionMenu({
  project,
  busy = false,
  onEdit,
  onPreview,
  onDuplicate,
  onTogglePublish,
  onToggleHomepage,
  onToggleHeroSlider,
  onArchive,
  onDelete,
}) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, ready: false })
  const btnRef = useRef(null)
  const menuRef = useRef(null)

  const updatePosition = useCallback(() => {
    if (!btnRef.current) return
    const btnRect = btnRef.current.getBoundingClientRect()
    const menuEl = menuRef.current
    const menuW = menuEl ? menuEl.offsetWidth : 236
    const menuH = menuEl ? menuEl.offsetHeight : 330
    const gap = 6
    const pad = 12

    // Horizontal: align right edge with button, clamp cleanly within viewport
    let left = btnRect.right - menuW
    if (left < pad) left = pad
    if (left + menuW > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - menuW - pad)
    }

    // Vertical: flip above the button if opening downward would clip the viewport bottom
    const spaceBelow = window.innerHeight - btnRect.bottom - pad
    const spaceAbove = btnRect.top - pad
    let top
    if (spaceBelow >= menuH + gap || spaceBelow >= spaceAbove) {
      top = Math.min(btnRect.bottom + gap, window.innerHeight - menuH - pad)
    } else {
      top = Math.max(pad, btnRect.top - menuH - gap)
    }

    setCoords({ top, left, ready: true })
  }, [])

  useLayoutEffect(() => {
    if (!open) return undefined
    updatePosition()
    const raf = window.requestAnimationFrame(updatePosition)
    return () => window.cancelAnimationFrame(raf)
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (e) => {
      const inBtn = btnRef.current && btnRef.current.contains(e.target)
      const inMenu = menuRef.current && menuRef.current.contains(e.target)
      if (!inBtn && !inMenu) setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btnRef.current?.focus()
      }
    }
    const onViewportChange = () => updatePosition()

    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
    }
  }, [open, updatePosition])

  const runAction = (fn) => {
    setOpen(false)
    fn?.()
  }

  const isPublished = project.status === 'published'
  const isArchived = project.status === 'archived'
  const viewHref = project.live || `/work/${project.slug}`

  const itemCls =
    'flex w-full items-center justify-between gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[13px] font-medium text-foreground transition-colors hover:bg-surface focus-visible:bg-surface focus-visible:outline-none'

  return (
    <div className="relative inline-block text-left">
      <button
        ref={btnRef}
        type="button"
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${project.title}`}
        onClick={() => setOpen((v) => !v)}
        className={`grid h-8 w-8 place-content-center rounded-[8px] border transition-colors disabled:opacity-45 ${
          open
            ? 'border-brand bg-brand/12 text-accent-text'
            : 'border-line bg-canvas text-secondary hover:border-line-strong hover:text-foreground'
        }`}
      >
        <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="8" cy="3" r="1.3" />
          <circle cx="8" cy="8" r="1.3" />
          <circle cx="8" cy="13" r="1.3" />
        </svg>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`${project.title} actions`}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              opacity: coords.ready ? 1 : 0,
            }}
            className="z-[150] w-[238px] rounded-[12px] border border-line-strong bg-[#0B1424] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.58)] ring-1 ring-white/[0.04] transition-opacity duration-100 [html[data-theme='light']_&]:bg-white [html[data-theme='light']_&]:shadow-[0_18px_42px_rgba(16,24,40,0.16)] [html[data-theme='light']_&]:ring-black/[0.04]"
          >
            {/* Primary Actions */}
            <a
              href={viewHref}
              target="_blank"
              rel="noreferrer"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemCls}
            >
              <span className="flex items-center gap-2.5">
                <MenuIcon type="view" className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span>View Live</span>
              </span>
              <span className="text-[11px] text-secondary" aria-hidden="true">
                ↗
              </span>
            </a>

            <button type="button" role="menuitem" onClick={() => runAction(onEdit)} className={itemCls}>
              <span className="flex items-center gap-2.5">
                <MenuIcon type="edit" className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span>Edit Project</span>
              </span>
            </button>

            <button type="button" role="menuitem" onClick={() => runAction(onPreview)} className={itemCls}>
              <span className="flex items-center gap-2.5">
                <MenuIcon type="preview" className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span>Quick Preview</span>
              </span>
            </button>

            <button type="button" role="menuitem" onClick={() => runAction(onDuplicate)} className={itemCls}>
              <span className="flex items-center gap-2.5">
                <MenuIcon type="duplicate" className="h-3.5 w-3.5 shrink-0 text-secondary" />
                <span>Duplicate as Draft</span>
              </span>
            </button>

            <div className="my-1.5 border-t border-line" role="separator" />

            {/* Visibility & Placement */}
            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(onTogglePublish)}
              className={itemCls}
            >
              <span className="flex items-center gap-2.5">
                <MenuIcon type="publish" className="h-3.5 w-3.5 shrink-0 text-accent-text" />
                <span className="text-accent-text">
                  {isPublished ? 'Move to Draft' : 'Publish Live'}
                </span>
              </span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                  isPublished
                    ? 'bg-emerald-500/15 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-700'
                    : 'bg-amber-500/15 text-amber-300 [html[data-theme="light"]_&]:text-amber-700'
                }`}
              >
                {isPublished ? 'Live' : 'Draft'}
              </span>
            </button>

            {onToggleHomepage && (
              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(onToggleHomepage)}
                className={itemCls}
              >
                <span className="flex items-center gap-2.5">
                  <MenuIcon type="home" className="h-3.5 w-3.5 shrink-0 text-secondary" />
                  <span>Show on Homepage</span>
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    project.featured ? 'bg-brand shadow-[0_0_8px_rgba(34,211,238,0.65)]' : 'bg-line-strong'
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}

            {onToggleHeroSlider && (
              <button
                type="button"
                role="menuitem"
                onClick={() => runAction(onToggleHeroSlider)}
                className={itemCls}
              >
                <span className="flex items-center gap-2.5">
                  <MenuIcon type="hero" className="h-3.5 w-3.5 shrink-0 text-secondary" />
                  <span>Show in Hero Slider</span>
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    project.showInHeroSlider
                      ? 'bg-brand shadow-[0_0_8px_rgba(34,211,238,0.65)]'
                      : 'bg-line-strong'
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}

            {(onArchive || onDelete) && (
              <>
                <div className="my-1.5 border-t border-line" role="separator" />

                {/* Archive & Permanent Delete (SUPER_ADMIN only) */}
                {onArchive && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAction(onArchive)}
                    className="flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[13px] font-medium text-amber-300 transition-colors hover:bg-amber-500/10 [html[data-theme='light']_&]:text-amber-700"
                  >
                    <MenuIcon type="archive" className="h-3.5 w-3.5 shrink-0" />
                    <span>{isArchived ? 'Restore to Draft' : 'Archive Project'}</span>
                  </button>
                )}

                {onDelete && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAction(onDelete)}
                    className="flex w-full items-center gap-2.5 rounded-[7px] px-2.5 py-2 text-left text-[13px] font-medium text-rose-400 transition-colors hover:bg-rose-500/12 [html[data-theme='light']_&]:text-rose-700"
                  >
                    <MenuIcon type="delete" className="h-3.5 w-3.5 shrink-0" />
                    <span>Delete Project</span>
                  </button>
                )}
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  )
}
