import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const SHOWCASE_FALLBACK = [
  {
    id: 'laila-shamsi',
    slug: 'laila-shamsi',
    name: "UMI'Z WORLD (Laila Shamsi)",
    category: 'MERN E-Commerce · lailashamsi.com',
    desktopImage: '/portfolio/laila-shamsi-desktop.webp',
    desktopSrcSet: '/portfolio/laila-shamsi-desktop-768.webp 768w, /portfolio/laila-shamsi-desktop.webp 1280w',
    mobileImage: '/portfolio/laila-shamsi-mobile.webp',
    mobileSrcSet: '/portfolio/laila-shamsi-mobile-260.webp 260w, /portfolio/laila-shamsi-mobile.webp 390w',
    live: 'https://www.lailashamsi.com/',
  },
  {
    id: 'pulse-social',
    slug: 'pulse-social',
    name: 'Pulse Social',
    category: 'Full-Stack Web Application',
    desktopImage: '/portfolio/pulse-social.webp',
    desktopSrcSet: '/portfolio/pulse-social-768.webp 768w, /portfolio/pulse-social.webp 1280w',
    mobileImage: '/portfolio/pulse-social-mobile.webp',
    live: 'https://code-alpha-social-media-app-psi.vercel.app/',
  },
  {
    id: 'grit-digital',
    slug: 'grit-digital',
    name: 'Grit Digital',
    category: 'Digital & AI Agency Website',
    desktopImage: '/portfolio/grit-digital.webp',
    desktopSrcSet: '/portfolio/grit-digital-768.webp 768w, /portfolio/grit-digital.webp 1200w',
    mobileImage: null,
    live: null,
  },
]

function ArrowIcon({ direction = 'right', className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === 'left' ? (
        <path d="M10.5 3.5 6 8l4.5 4.5" />
      ) : direction === 'diag' ? (
        <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
      ) : (
        <path d="M5.5 3.5 10 8l-4.5 4.5" />
      )}
    </svg>
  )
}

function ProjectSurfaceLink({ project, className, style, ariaLabel, children }) {
  if (project.live) {
    return (
      <a
        href={project.live}
        target="_blank"
        rel="noreferrer"
        aria-label={ariaLabel}
        className={className}
        style={style}
      >
        {children}
      </a>
    )
  }

  return (
    <Link to={`/work/${project.slug}`} aria-label={ariaLabel} className={className} style={style}>
      {children}
    </Link>
  )
}

export default function HeroShowcaseRail({ projects = [] }) {
  const [index, setIndex] = useState(0)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [loadedMap, setLoadedMap] = useState({})
  const stageRef = useRef(null)

  const slides = useMemo(() => {
    const valid = (projects || []).filter((p) => p && (p.desktopImage || p.coverImage))
    const heroFlagged = valid.filter((p) => p.showInHeroSlider)
    const source = heroFlagged.length > 0 ? heroFlagged : valid.slice(0, 3)
    if (!source.length) return SHOWCASE_FALLBACK

    return source.map((p) => ({
      id: p.id || p._id || p.slug,
      slug: p.slug || p._id,
      name: p.title,
      category: p.industry || p.category || 'Portfolio Project',
      desktopImage: p.desktopImage || p.coverImage,
      desktopSrcSet: p.coverSrcSet,
      mobileImage: p.mobileImage || null,
      mobileSrcSet: p.mobileSrcSet,
      live: p.live && p.live.startsWith('http') ? p.live : null,
    }))
  }, [projects])

  const total = slides.length
  const safeIndex = total > 0 ? index % total : 0
  const active = slides[safeIndex]

  // Warm secondary slide images quietly after idle so switching never displays an empty frame
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const warm = () => {
      slides.slice(1).forEach((proj) => {
        if (proj.desktopImage) {
          const dImg = new Image()
          dImg.src = proj.desktopImage
        }
        if (proj.mobileImage) {
          const mImg = new Image()
          mImg.src = proj.mobileImage
        }
      })
    }
    const id = window.setTimeout(warm, 900)
    return () => window.clearTimeout(id)
  }, [slides])

  const prev = () => setIndex((i) => (i - 1 + total) % total)
  const next = () => setIndex((i) => (i + 1) % total)

  const handleMouseMove = (e) => {
    if (typeof window === 'undefined') return
    if (window.innerWidth < 1024) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setOffset({ x: nx * 10, y: ny * 8 })
  }

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 })
  }

  const markLoaded = (key) => {
    setLoadedMap((prevMap) => (prevMap[key] ? prevMap : { ...prevMap, [key]: true }))
  }

  const desktopKey = `d-${active.id}`
  const mobileKey = `m-${active.id}`
  const counterLabel = `${String(safeIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`

  return (
    <div
      ref={stageRef}
      data-hero="visual"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="w-full min-w-0"
    >
      {/* Composition Stage: Desktop Browser Mockup + Overlapping Real Mobile Preview */}
      <div className="relative pb-4 pr-2 sm:pb-8 sm:pr-5">
        <ProjectSurfaceLink
          project={active}
          ariaLabel={
            active.live
              ? `Open ${active.name} live website`
              : `View ${active.name} case study`
          }
          className="group block overflow-hidden rounded-[12px] border border-line bg-surface shadow-[0_14px_36px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-out sm:shadow-[0_24px_64px_rgba(0,0,0,0.22)]"
          style={{
            transform: `translate3d(${offset.x * 0.45}px, ${offset.y * 0.45}px, 0)`,
          }}
        >
          <div className="flex h-6 items-center gap-1.5 border-b border-line bg-canvas-subtle px-3 sm:h-8 sm:px-3.5">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary/35 sm:h-2 sm:w-2" />
            <span className="h-1.5 w-1.5 rounded-full bg-secondary/35 sm:h-2 sm:w-2" />
            <span className="h-1.5 w-1.5 rounded-full bg-secondary/35 sm:h-2 sm:w-2" />
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E182B]">
            {/* Structured fallback surface so device frame never looks empty while loading */}
            {!loadedMap[desktopKey] && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-[#0E182B] p-5 sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <div className="h-2.5 w-24 rounded bg-white/10" />
                  <div className="flex gap-2">
                    <div className="h-2 w-10 rounded bg-white/10" />
                    <div className="h-2 w-10 rounded bg-white/10" />
                  </div>
                </div>
                <div className="space-y-2.5">
                  <div className="h-3 w-28 rounded bg-[#22D3EE]/25" />
                  <div className="h-5 w-3/4 rounded bg-white/12" />
                  <div className="h-3 w-1/2 rounded bg-white/8" />
                </div>
                <div className="text-[11.5px] font-medium text-secondary">
                  {active.name}
                </div>
              </div>
            )}

            <img
              src={active.desktopImage}
              srcSet={active.desktopSrcSet}
              sizes="(max-width: 1024px) 92vw, 46vw"
              alt={`${active.name} desktop interface`}
              width="1280"
              height="800"
              fetchPriority={safeIndex === 0 ? 'high' : 'auto'}
              decoding="async"
              onLoad={() => markLoaded(desktopKey)}
              className="relative z-10 h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            />
          </div>
        </ProjectSurfaceLink>

        {/* Overlapping Real Mobile Preview (Rendered only when real mobile capture exists) */}
        {active.mobileImage && (
          <ProjectSurfaceLink
            project={active}
            ariaLabel={`Open ${active.name} mobile experience`}
            className="absolute right-0 bottom-0 z-20 block w-[22%] min-w-[70px] max-w-[96px] overflow-hidden rounded-[14px] border border-line-strong bg-navy p-[3px] shadow-[0_12px_28px_rgba(0,0,0,0.34)] transition-transform duration-300 ease-out sm:w-[27%] sm:min-w-[96px] sm:max-w-[156px] sm:rounded-[22px] sm:p-[5px] sm:shadow-[0_20px_48px_rgba(0,0,0,0.42)]"
            style={{
              transform: `translate3d(${offset.x * -0.8}px, ${offset.y * -0.7}px, 0)`,
            }}
          >
            <div className="relative aspect-[9/18] w-full overflow-hidden rounded-[11px] bg-[#0E182B] sm:rounded-[17px]">
              {!loadedMap[mobileKey] && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-[#0E182B] p-2.5"
                >
                  <div className="h-1.5 w-8 rounded bg-white/12" />
                  <div className="space-y-1.5">
                    <div className="h-2 w-4/5 rounded bg-[#22D3EE]/25" />
                    <div className="h-1.5 w-3/5 rounded bg-white/10" />
                  </div>
                  <div className="h-3 w-full rounded bg-white/8" />
                </div>
              )}

              <img
                src={active.mobileImage}
                srcSet={active.mobileSrcSet}
                sizes="(max-width: 640px) 96px, 162px"
                alt={`${active.name} mobile interface`}
                width="390"
                height="780"
                decoding="async"
                onLoad={() => markLoaded(mobileKey)}
                className="relative z-10 h-full w-full object-cover object-top"
              />
            </div>
          </ProjectSurfaceLink>
        )}
      </div>

      {/* Minimal Editorial Caption + Separated Project Counter & Controls on Narrow Screens */}
      <div className="mt-2.5 flex flex-col items-stretch gap-2.5 border-t border-line pt-3 sm:mt-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-4">
        <Link to={`/work/${active.slug}`} className="group block min-w-0 py-0.5">
          <p className="flex items-start gap-1.5 font-display text-[14.5px] font-bold leading-snug tracking-[-0.015em] text-foreground transition-colors group-hover:text-accent-text sm:items-center sm:text-[15px]">
            <span>{active.name}</span>
            <ArrowIcon
              direction="diag"
              className="mt-1 h-3.5 w-3.5 shrink-0 text-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-text sm:mt-0"
            />
          </p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-secondary sm:text-[13px]">
            {active.category}
          </p>
        </Link>

        <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-line/60 pt-2.5 sm:justify-end sm:gap-3 sm:border-t-0 sm:pt-0">
          <span className="text-xs font-medium tabular-nums tracking-[0.08em] text-secondary">
            {counterLabel}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous project"
              className="grid h-11 w-11 place-content-center rounded-[8px] border border-line text-secondary transition-colors duration-200 hover:border-line-strong hover:bg-surface hover:text-foreground sm:h-9 sm:w-9"
            >
              <ArrowIcon direction="left" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next project"
              className="grid h-11 w-11 place-content-center rounded-[8px] border border-line text-secondary transition-colors duration-200 hover:border-line-strong hover:bg-surface hover:text-foreground sm:h-9 sm:w-9"
            >
              <ArrowIcon direction="right" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
