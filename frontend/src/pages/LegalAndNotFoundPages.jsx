import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/ui/PageHeader.jsx'
import SEO from '../components/ui/SEO.jsx'
import { brand } from '../data.js'
import { legalNavList, legalPages } from '../data/legalPages.js'

function sanitizeLegalHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '')
}

export function LegalPage({ pageKey, legalConfig }) {
  const doc = legalPages[pageKey]
  if (!doc) return <NotFoundPage />

  if (legalConfig?.published && legalConfig?.content?.trim()) {
    const customTitle = legalConfig.title?.trim() || doc.title
    const customSummary = legalConfig.subtitle?.trim() || doc.summary
    const eyebrow = legalConfig.lastUpdated
      ? `${doc.eyebrow} · Last Updated ${legalConfig.lastUpdated}`
      : doc.eyebrow

    return (
      <>
        <SEO title={customTitle} path={`/${doc.slug}`} description={customSummary} />
        <PageHeader
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: customTitle },
          ]}
          eyebrow={eyebrow}
          title={customTitle}
          description={customSummary}
        />
        <section className="bg-[#0C1526] px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20 [html[data-theme='light']_&]:bg-offwhite">
          <div className="mx-auto w-full max-w-4xl">
            <article
              className="space-y-4 text-[15.5px] leading-[1.75] text-secondary [&_a]:text-accent-text [&_a]:underline [&_h2]:pt-4 [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:pt-2 [&_h3]:font-display [&_h3]:text-[18px] [&_h3]:font-bold [&_h3]:text-foreground [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-6"
              dangerouslySetInnerHTML={{ __html: sanitizeLegalHtml(legalConfig.content) }}
            />
          </div>
        </section>
      </>
    )
  }

  return <LegalDocument key={doc.slug} doc={doc} />
}

function LegalDocument({ doc }) {
  const [activeId, setActiveId] = useState(doc.sections?.[0]?.id || '')
  const [mobileTocOpen, setMobileTocOpen] = useState(false)

  useEffect(() => {
    if (!doc.sections?.length || typeof IntersectionObserver === 'undefined') return undefined
    const els = doc.sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean)
    if (!els.length) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id)
        }
      },
      { rootMargin: '-18% 0px -68% 0px', threshold: 0.01 },
    )

    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [doc])

  const headerEyebrow = doc.confirmedUpdatedAt
    ? `${doc.eyebrow} · Last Updated ${doc.confirmedUpdatedAt}`
    : `${doc.eyebrow} · Draft Pending Owner & Legal Review`

  return (
    <>
      <SEO
        title={doc.title}
        path={`/${doc.slug}`}
        description={doc.summary}
        noIndex={Boolean(doc.isDraft)}
      />

      <PageHeader
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: doc.title },
        ]}
        eyebrow={headerEyebrow}
        title={doc.title}
        description={doc.summary}
      />

      <section className="bg-[#0C1526] px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20 [html[data-theme='light']_&]:bg-offwhite">
        <div className="mx-auto w-full max-w-7xl">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-14">
            {/* LEFT: Persistent Desktop Section Navigation + Legal Cross-Links */}
            <aside
              aria-label="Document navigation"
              className="hidden lg:sticky lg:top-28 lg:col-span-4 lg:block"
            >
              <div className="space-y-8 border-r border-line pr-8">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                    On This Page
                  </p>
                  <nav aria-label="Table of contents" className="mt-4">
                    <ol className="space-y-1.5">
                      {doc.sections.map((sec) => {
                        const isActive = activeId === sec.id
                        return (
                          <li key={sec.id}>
                            <a
                              href={`#${sec.id}`}
                              onClick={() => setActiveId(sec.id)}
                              className={`block border-l-2 py-1 pl-3.5 text-[13.5px] leading-snug transition-colors duration-150 ${
                                isActive
                                  ? 'border-brand font-semibold text-foreground'
                                  : 'border-transparent text-secondary hover:border-line-strong hover:text-foreground'
                              }`}
                            >
                              {sec.heading}
                            </a>
                          </li>
                        )
                      })}
                    </ol>
                  </nav>
                </div>

                <div className="border-t border-line pt-6">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-secondary">
                    Legal Pages
                  </p>
                  <ul className="mt-3 space-y-2">
                    {legalNavList.map((item) => {
                      const current = item.slug === doc.slug
                      return (
                        <li key={item.slug}>
                          <Link
                            to={item.to}
                            aria-current={current ? 'page' : undefined}
                            className={`text-[13.5px] transition-colors ${
                              current
                                ? 'font-semibold text-accent-text'
                                : 'text-secondary hover:text-foreground'
                            }`}
                          >
                            {item.label}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </aside>

            {/* RIGHT: Reading-Focused Content Column */}
            <article className="min-w-0 lg:col-span-8">
              <div className="max-w-[68ch] space-y-8">
                {/* Mobile Collapsible Table of Contents (< lg) */}
                <div className="rounded-[12px] border border-line bg-surface lg:hidden">
                  <button
                    type="button"
                    aria-expanded={mobileTocOpen}
                    aria-controls="mobile-legal-toc"
                    onClick={() => setMobileTocOpen((v) => !v)}
                    className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left"
                  >
                    <span className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                      Table of Contents ({doc.sections.length})
                    </span>
                    <svg
                      className={`h-4 w-4 text-secondary transition-transform duration-200 ${mobileTocOpen ? 'rotate-180 text-accent-text' : ''}`}
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                  </button>
                  {mobileTocOpen && (
                    <nav id="mobile-legal-toc" aria-label="Mobile table of contents" className="border-t border-line px-4 py-3">
                      <ol className="space-y-1">
                        {doc.sections.map((sec) => (
                          <li key={sec.id}>
                            <a
                              href={`#${sec.id}`}
                              onClick={() => setMobileTocOpen(false)}
                              className="inline-flex min-h-[38px] items-center text-[14px] text-secondary transition-colors hover:text-foreground"
                            >
                              {sec.heading}
                            </a>
                          </li>
                        ))}
                      </ol>
                    </nav>
                  )}
                </div>

                {/* Draft Status & Missing Info Notice (Shown while isDraft is true) */}
                {doc.isDraft && (
                  <aside
                    aria-label="Draft policy notice"
                    className="space-y-3 rounded-[12px] border border-amber-400/35 bg-amber-500/10 p-4 sm:p-5"
                  >
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-amber-300 [html[data-theme='light']_&]:text-amber-800">
                      Draft Notice · Excluded From Public Indexing
                    </p>
                    <p className="text-[14px] leading-[1.65] text-foreground">
                      {doc.reviewNotice}
                    </p>
                    {doc.missingBusinessInfo?.length > 0 && (
                      <div className="border-t border-amber-400/25 pt-3">
                        <p className="text-[12.5px] font-semibold text-foreground">
                          Items flagged for owner and legal review before publication:
                        </p>
                        <ul className="mt-2 space-y-1.5 text-[13.5px] leading-[1.55] text-secondary">
                          {doc.missingBusinessInfo.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </aside>
                )}

                {/* Cookie Policy Live Codebase Storage Audit Summary Table */}
                {doc.storageAudit?.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="font-display text-[19px] font-bold tracking-[-0.02em] text-foreground sm:text-[21px]">
                      Current Storage &amp; Tracking Audit
                    </h2>
                    <div className="divide-y divide-line rounded-[12px] border border-line bg-surface">
                      {doc.storageAudit.map((row) => (
                        <div key={row.technology} className="space-y-1.5 p-4 sm:p-5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-display text-[15.5px] font-bold text-foreground">
                              {row.technology}
                            </h3>
                            <span className="text-[12px] font-semibold text-accent-text">
                              {row.status}
                            </span>
                          </div>
                          <p className="text-[13px] font-medium text-foreground/85">
                            Key / Scope: <code className="rounded bg-canvas px-1.5 py-0.5 text-[12.5px]">{row.name}</code>
                          </p>
                          <p className="text-[14px] leading-[1.62] text-secondary">
                            {row.purpose}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Main Policy Sections */}
                <div className="divide-y divide-line">
                  {doc.sections.map((sec) => (
                    <section
                      key={sec.id}
                      id={sec.id}
                      aria-labelledby={`${sec.id}-title`}
                      className="scroll-mt-28 space-y-3.5 py-7 first:pt-0 last:pb-0"
                    >
                      <h2
                        id={`${sec.id}-title`}
                        className="font-display text-[20px] font-bold leading-snug tracking-[-0.02em] text-foreground sm:text-[22px]"
                      >
                        {sec.heading}
                      </h2>

                      {sec.paragraphs?.map((para) => (
                        <p
                          key={para}
                          className="text-[15.5px] leading-[1.76] text-secondary"
                        >
                          {para}
                        </p>
                      ))}

                      {sec.bullets?.length > 0 && (
                        <ul className="space-y-2 pt-1">
                          {sec.bullets.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 text-[15px] leading-[1.68] text-secondary"
                            >
                              <span
                                className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {sec.note && (
                        <p className="border-l-2 border-brand pl-4 text-[14.5px] font-medium leading-[1.65] text-foreground">
                          {sec.note}
                        </p>
                      )}
                    </section>
                  ))}
                </div>

                {/* Bottom Related Legal Navigation (Useful on Mobile & End of Reading) */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-7">
                  <div className="flex flex-wrap items-center gap-4 text-[13.5px]">
                    {legalNavList.map((item) => {
                      const current = item.slug === doc.slug
                      return (
                        <Link
                          key={item.slug}
                          to={item.to}
                          aria-current={current ? 'page' : undefined}
                          className={
                            current
                              ? 'font-semibold text-accent-text'
                              : 'text-secondary transition-colors hover:text-foreground'
                          }
                        >
                          {item.label}
                        </Link>
                      )
                    })}
                  </div>
                  <Link
                    to="/contact"
                    className="text-[13.5px] font-semibold text-accent-text transition-colors hover:text-foreground"
                  >
                    Questions? Contact Us ↗
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  )
}

export function NotFoundPage() {
  return (
    <>
      <SEO
        title="Page Not Found (404)"
        path="/404"
        description={`The page you requested could not be found on ${brand.name}.`}
        noIndex
      />

      <section className="flex min-h-[70vh] items-center bg-canvas px-4 pt-[96px] pb-16 sm:px-6 sm:pt-[116px] lg:px-8">
        <div className="mx-auto w-full max-w-2xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-text">
            Error 404
          </p>
          <h1 className="font-display text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-[1.06] tracking-[-0.035em] text-foreground">
            This page could not be found.
          </h1>
          <p className="text-[15.5px] leading-[1.68] text-secondary">
            The URL may have moved or does not exist. Explore our work, browse services or return to the homepage.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-sm font-semibold text-navy transition-colors hover:bg-[#47DEF2] sm:min-h-[48px] sm:px-6"
            >
              Back to Home
            </Link>
            <Link
              to="/work"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground hover:bg-surface sm:min-h-[48px]"
            >
              View Selected Work
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-[44px] items-center justify-center px-3 text-sm font-medium text-secondary hover:text-foreground"
            >
              Contact Us →
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
