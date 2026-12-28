import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

function DiagonalArrow({ className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}

export function RevealFrame({ children, className = '', delay = 0 }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true
    return (
      window.innerWidth < 768 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
  })

  useEffect(() => {
    if (visible) return undefined
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -60px 0px', threshold: 0.08 },
    )
    observer.observe(el)

    const fallback = window.setTimeout(() => setVisible(true), 1200)
    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [visible])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-[opacity,transform] duration-700 ease-out ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  )
}

export default function PortfolioShowcase({ projects = [] }) {
  // Compact Homepage Featured Work: 3 balanced cards on lg+, 2 cols on md, 1 col on mobile
  const featured = projects.filter((p) => p && p.featured !== false).slice(0, 3)

  return (
    <div className="space-y-8 sm:space-y-12">
      <div className="grid grid-cols-1 gap-7 md:grid-cols-2 md:gap-8 lg:grid-cols-3 lg:gap-8">
        {featured.map((item, idx) => {
          const detailPath = `/work/${item.slug || item._id}`
          // Use genuine alternative capture on homepage when available so Hero image is not repeated immediately
          const cardImg = item.featuredImage || item.coverImage
          const cardSrcSet = item.featuredImage ? undefined : item.coverSrcSet

          return (
            <RevealFrame key={item._id || item.slug} delay={idx * 70}>
              <article className="group flex h-full flex-col">
                <Link
                  to={detailPath}
                  aria-label={`View ${item.title} project`}
                  className="block w-full overflow-hidden rounded-[14px] bg-navy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand sm:rounded-[16px]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    {cardImg ? (
                      <img
                        src={cardImg}
                        srcSet={cardSrcSet}
                        sizes="(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 31vw"
                        alt={`${item.title} (${item.category})`}
                        loading="lazy"
                        decoding="async"
                        width="1280"
                        height="800"
                        className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                      />
                    ) : (
                      <div className="grid h-full w-full place-content-center bg-surface text-sm text-secondary">
                        Preview unavailable
                      </div>
                    )}
                  </div>
                </Link>

                <div className="mt-4 flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <p className="text-[11.5px] font-medium uppercase tracking-[0.12em] text-secondary">
                      {item.category}
                    </p>
                    <h3 className="mt-1 font-display text-[19px] font-bold leading-snug tracking-[-0.02em] text-foreground sm:text-[20px]">
                      <Link to={detailPath} className="transition-colors hover:text-accent-text">
                        {item.title}
                      </Link>
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[14px] leading-[1.58] text-secondary">
                      {item.shortDescription || item.workSummary || item.goal}
                    </p>
                  </div>

                  <div>
                    <Link
                      to={detailPath}
                      className="group/link inline-flex min-h-[40px] items-center gap-1.5 text-[13.5px] font-semibold text-foreground transition-colors hover:text-accent-text"
                    >
                      <span>View Project</span>
                      <DiagonalArrow className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                    </Link>
                  </div>
                </div>
              </article>
            </RevealFrame>
          )
        })}
      </div>

      {/* Prominent CTA to Dedicated All Work Gallery */}
      <div className="flex flex-col items-start justify-between gap-3.5 border-t border-line pt-6 sm:flex-row sm:items-center sm:gap-4 sm:pt-8">
        <p className="text-[14.5px] leading-[1.55] text-secondary sm:text-[15px]">
          Browse verified client builds, internal web products and studio explorations.
        </p>
        <Link
          to="/work"
          className="group inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[10px] bg-brand px-5 py-2.5 text-[14px] font-semibold text-navy transition-colors duration-200 hover:bg-[#47DEF2] sm:min-h-[46px] sm:px-6"
        >
          <span>View All Work</span>
          <DiagonalArrow className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </div>
  )
}
