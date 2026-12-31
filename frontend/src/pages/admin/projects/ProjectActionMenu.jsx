import { useEffect, useRef, useState } from 'react'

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
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const btnRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btnRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const runAction = (fn) => {
    setOpen(false)
    fn?.()
  }

  const isPublished = project.status === 'published'
  const isArchived = project.status === 'archived'
  const viewHref = project.live || `/work/${project.slug}`

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        ref={btnRef}
        type="button"
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${project.title}`}
        onClick={() => setOpen((v) => !v)}
        className="grid h-9 w-9 place-content-center rounded-[8px] border border-line bg-canvas text-secondary transition-colors hover:border-line-strong hover:text-foreground disabled:opacity-45"
      >
        <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="8" cy="3" r="1.35" />
          <circle cx="8" cy="8" r="1.35" />
          <circle cx="8" cy="13" r="1.35" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`${project.title} actions`}
          className="absolute right-0 z-40 mt-1.5 w-56 origin-top-right rounded-[11px] border border-line-strong bg-canvas p-1.5 shadow-[0_18px_44px_rgba(0,0,0,0.42)] [html[data-theme='light']_&]:bg-white [html[data-theme='light']_&]:shadow-[0_14px_34px_rgba(16,24,40,0.14)]"
        >
          <a
            href={viewHref}
            target="_blank"
            rel="noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-between rounded-[7px] px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-surface"
          >
            <span>View Project</span>
            <span className="text-xs text-secondary" aria-hidden="true">
              ↗
            </span>
          </a>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onEdit)}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-[13px] font-medium text-foreground transition-colors hover:bg-surface"
          >
            Edit Project
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onPreview)}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-[13px] font-medium text-foreground transition-colors hover:bg-surface"
          >
            Preview
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onDuplicate)}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-[13px] font-medium text-foreground transition-colors hover:bg-surface"
          >
            Duplicate as Draft
          </button>

          <div className="my-1 border-t border-line" role="separator" />

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onTogglePublish)}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-[13px] font-medium text-accent-text transition-colors hover:bg-surface"
          >
            {isPublished ? 'Unpublish (Move to Draft)' : 'Publish Project'}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onToggleHomepage)}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-[13px] font-medium text-foreground transition-colors hover:bg-surface"
          >
            {project.featured ? 'Remove from Homepage' : 'Add to Homepage'}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onToggleHeroSlider)}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-[13px] font-medium text-foreground transition-colors hover:bg-surface"
          >
            {project.showInHeroSlider ? 'Remove from Hero Slider' : 'Add to Hero Slider'}
          </button>

          <div className="my-1 border-t border-line" role="separator" />

          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(onArchive)}
            className="flex w-full items-center rounded-[7px] px-3 py-2 text-left text-[13px] font-medium text-rose-400 transition-colors hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
          >
            {isArchived ? 'Restore to Draft' : 'Archive Project'}
          </button>
        </div>
      )}
    </div>
  )
}
