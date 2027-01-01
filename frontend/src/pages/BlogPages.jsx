import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchPublicBlogBySlug } from '../api.js'
import CtaSection from '../components/ui/CtaSection.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import SEO from '../components/ui/SEO.jsx'
import { brand } from '../data.js'
import {
  BLOG_CATEGORIES,
  blogPosts,
  getPublishedPostBySlug,
  getRelatedPosts,
} from '../data/blogPosts.js'
import {
  formatDisplayDate,
  parseMarkdown,
  tokenizeInline,
} from '../lib/markdown.js'
import { NotFoundPage } from './LegalAndNotFoundPages.jsx'

const PAGE_SIZE = 6

function normalizeLiveBlogPost(item) {
  if (!item) return null
  const content = String(item.content || '')
  const isHtml = /<\/?(p|h2|h3|ul|ol|li|blockquote|strong|em|div|br)\b/i.test(content)
  return {
    slug: item.slug,
    title: item.title,
    category: item.category || 'Web Development',
    excerpt: item.excerpt || '',
    content,
    isHtml,
    coverImage: item.coverImage || '/og-image.jpg',
    ogImage: item.ogImage || item.coverImage || '/og-image.jpg',
    coverAlt: item.title,
    readTime: item.readingTime || '5 min read',
    publishedAt: item.publishedAt || item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || item.publishedAt || item.createdAt || new Date().toISOString(),
    seoTitle: item.seoTitle || item.title,
    seoDescription: item.seoDescription || item.excerpt || '',
    canonicalUrl: item.canonicalUrl || '',
    featured: false,
    author: {
      name: item.authorName || 'Syed Ahmad Mohayyudin',
      role: 'Author · Syed Ahmad Digital',
      location: 'Multan, Pakistan',
      avatar: '/founder.webp',
      profilePath: '/about',
    },
    internalLinks: [
      { label: 'Explore All Services', to: '/services' },
      { label: 'AI & Automation', to: '/ai-automation' },
      { label: 'Start a Project', to: '/contact' },
    ],
  }
}

function mergeBlogsWithFallback(liveBlogs = []) {
  const normalized = (liveBlogs || []).map(normalizeLiveBlogPost).filter(Boolean)
  if (!normalized.length) return blogPosts
  const seen = new Set(normalized.map((p) => p.slug))
  const remaining = blogPosts.filter((p) => !seen.has(p.slug))
  return [...normalized, ...remaining]
}

function sanitizeBlogHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '')
}

function DiagonalArrow({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}

function InlineMarkdown({ text }) {
  const tokens = tokenizeInline(text)
  return tokens.map((tok, idx) => {
    const key = `${tok.type}-${idx}`
    if (tok.type === 'strong') {
      return (
        <strong key={key} className="font-semibold text-foreground">
          {tok.value}
        </strong>
      )
    }
    if (tok.type === 'code') {
      return (
        <code
          key={key}
          className="rounded bg-surface px-1.5 py-0.5 text-[13.5px] font-medium text-accent-text"
        >
          {tok.value}
        </code>
      )
    }
    if (tok.type === 'link') {
      const isInternal = tok.href.startsWith('/')
      if (isInternal) {
        return (
          <Link
            key={key}
            to={tok.href}
            className="font-medium text-accent-text underline decoration-accent-text/40 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            {tok.label}
          </Link>
        )
      }
      return (
        <a
          key={key}
          href={tok.href}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-accent-text underline decoration-accent-text/40 underline-offset-4 transition-colors hover:text-foreground"
        >
          {tok.label}
        </a>
      )
    }
    return <Fragment key={key}>{tok.value}</Fragment>
  })
}

export function BlogPage({ liveBlogs = [] }) {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const allPosts = useMemo(() => mergeBlogsWithFallback(liveBlogs), [liveBlogs])

  const categoryCounts = useMemo(() => {
    const map = new Map()
    for (const cat of BLOG_CATEGORIES) map.set(cat, 0)
    for (const post of allPosts) {
      map.set(post.category, (map.get(post.category) || 0) + 1)
    }
    return map
  }, [allPosts])

  const featuredPost = useMemo(
    () => allPosts.find((p) => p.featured) || allPosts[0] || null,
    [allPosts],
  )

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allPosts.filter((post) => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) return false
      if (!q) return true
      const haystack = `${post.title} ${post.excerpt} ${post.category} ${post.content}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [allPosts, selectedCategory, query])

  const showFeaturedBanner =
    selectedCategory === 'All' && !query.trim() && page === 1 && Boolean(featuredPost)

  const gridSource = useMemo(() => {
    if (!showFeaturedBanner || !featuredPost) return filteredPosts
    return filteredPosts.filter((p) => p.slug !== featuredPost.slug)
  }, [filteredPosts, showFeaturedBanner, featuredPost])

  const totalPages = Math.max(1, Math.ceil(gridSource.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedPosts = gridSource.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat)
    setPage(1)
  }

  const handleSearchChange = (e) => {
    setQuery(e.target.value)
    setPage(1)
  }

  return (
    <>
      <SEO
        title="Blog & Insights | Web, SEO and AI Guides"
        path="/blog"
        description="Practical guides on fast web development, AI workflow automation, custom software, e-commerce and local SEO from Syed Ahmad Digital."
      />

      <PageHeader
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Blog' },
        ]}
        eyebrow="Blog & Insights"
        title="Practical notes on web, AI & business growth."
        description="Clear, experience-based articles written for business owners covering websites, custom software, local SEO and practical workflow automation."
      />

      {/* Search & Category Filter Controls */}
      <section
        aria-label="Filter and search articles"
        className="border-b border-line bg-canvas px-4 py-6 sm:px-6 sm:py-8 lg:px-8 [html[data-theme='light']_&]:bg-white"
      >
        <div className="mx-auto w-full max-w-7xl space-y-5">
          {/* Functional Search Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-md">
              <label htmlFor="blog-search" className="sr-only">
                Search articles
              </label>
              <input
                id="blog-search"
                type="search"
                value={query}
                onChange={handleSearchChange}
                placeholder="Search articles by topic or keyword..."
                className="h-[46px] w-full rounded-[10px] border border-line-strong bg-surface px-4 pr-10 text-[16px] text-foreground outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-secondary/75 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)] lg:text-[15px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setPage(1)
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-content-center rounded-md text-secondary hover:text-foreground"
                >
                  ×
                </button>
              )}
            </div>

            <p className="text-[13.5px] text-secondary">
              Showing <strong className="font-semibold text-foreground">{filteredPosts.length}</strong>{' '}
              published {filteredPosts.length === 1 ? 'article' : 'articles'}
            </p>
          </div>

          {/* Official 8 Blog Categories Filter Bar */}
          <div role="tablist" aria-label="Blog categories" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'All'}
              onClick={() => handleSelectCategory('All')}
              className={`min-h-[38px] rounded-[8px] border px-3.5 text-[13px] font-medium transition-colors ${
                selectedCategory === 'All'
                  ? 'border-brand bg-brand text-navy font-semibold'
                  : 'border-line bg-surface text-secondary hover:border-line-strong hover:text-foreground'
              }`}
            >
              All Insights ({allPosts.length})
            </button>

            {BLOG_CATEGORIES.map((cat) => {
              const count = categoryCounts.get(cat) || 0
              const active = selectedCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectCategory(cat)}
                  className={`min-h-[38px] rounded-[8px] border px-3.5 text-[13px] font-medium transition-colors ${
                    active
                      ? 'border-brand bg-brand text-navy font-semibold'
                      : count > 0
                        ? 'border-line bg-surface text-foreground/90 hover:border-line-strong hover:text-accent-text'
                        : 'border-line/70 bg-transparent text-secondary/75 hover:border-line-strong hover:text-foreground'
                  }`}
                >
                  <span>{cat}</span>
                  {count > 0 && (
                    <span className={`ml-1.5 text-[11.5px] ${active ? 'text-navy/80' : 'text-secondary'}`}>
                      ({count})
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Main Editorial Showcase & Grid */}
      <section className="bg-[#0C1526] px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24 [html[data-theme='light']_&]:bg-offwhite">
        <div className="mx-auto w-full max-w-7xl space-y-12 sm:space-y-16">
          {/* Featured Article Split Showcase */}
          {showFeaturedBanner && featuredPost && (
            <article className="group grid grid-cols-1 items-center gap-6 border-b border-line pb-10 sm:gap-8 sm:pb-14 lg:grid-cols-12 lg:gap-12">
              <Link
                to={`/blog/${featuredPost.slug}`}
                aria-label={`Read featured article: ${featuredPost.title}`}
                className="block overflow-hidden rounded-[14px] bg-navy sm:rounded-[16px] lg:col-span-7"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={featuredPost.coverImage}
                    srcSet={featuredPost.coverSrcSet || undefined}
                    sizes="(max-width: 1024px) 92vw, 56vw"
                    alt={featuredPost.coverAlt || featuredPost.title}
                    width="1280"
                    height="800"
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>
              </Link>

              <div className="min-w-0 space-y-4 lg:col-span-5">
                <div className="flex flex-wrap items-center gap-2.5 text-[12px] font-medium text-secondary">
                  <span className="font-semibold uppercase tracking-[0.12em] text-accent-text">
                    Featured · {featuredPost.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredPost.readTime}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={featuredPost.publishedAt}>
                    {formatDisplayDate(featuredPost.publishedAt)}
                  </time>
                </div>

                <h2 className="font-display text-[clamp(1.5rem,2.5vw,2.2rem)] font-extrabold leading-[1.15] tracking-[-0.028em] text-foreground">
                  <Link
                    to={`/blog/${featuredPost.slug}`}
                    className="transition-colors group-hover:text-accent-text"
                  >
                    {featuredPost.title}
                  </Link>
                </h2>

                <p className="text-[15px] leading-[1.68] text-secondary">
                  {featuredPost.excerpt}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={featuredPost.author.avatar}
                      alt={featuredPost.author.name}
                      width="32"
                      height="32"
                      loading="lazy"
                      decoding="async"
                      className="h-8 w-8 rounded-full object-cover object-top"
                    />
                    <div className="text-[12.5px] leading-tight">
                      <p className="font-semibold text-foreground">{featuredPost.author.name}</p>
                      <p className="text-secondary">{featuredPost.author.role}</p>
                    </div>
                  </div>

                  <Link
                    to={`/blog/${featuredPost.slug}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-accent-text transition-colors hover:text-foreground"
                  >
                    <span>Read Article</span>
                    <DiagonalArrow />
                  </Link>
                </div>
              </div>
            </article>
          )}

          {/* Editorial Article Grid or Helpful Empty State */}
          {paginatedPosts.length > 0 ? (
            <div className="grid grid-cols-1 gap-8 sm:gap-10 md:grid-cols-2 lg:gap-12">
              {paginatedPosts.map((post) => (
                <article key={post.slug} className="group flex flex-col">
                  <Link
                    to={`/blog/${post.slug}`}
                    className="block aspect-[16/10] overflow-hidden rounded-[14px] bg-navy"
                  >
                    <img
                      src={post.coverImage}
                      srcSet={post.coverSrcSet || undefined}
                      sizes="(max-width: 768px) 92vw, 46vw"
                      alt={post.coverAlt || post.title}
                      loading="lazy"
                      decoding="async"
                      width="1200"
                      height="750"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5 text-[12px] font-medium text-secondary sm:mt-5">
                    <span className="font-semibold text-accent-text">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.readTime}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={post.publishedAt}>{formatDisplayDate(post.publishedAt)}</time>
                  </div>

                  <h2 className="mt-2 font-display text-[20px] font-bold leading-snug tracking-[-0.02em] text-foreground sm:text-[22px]">
                    <Link
                      to={`/blog/${post.slug}`}
                      className="transition-colors group-hover:text-accent-text"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  <p className="mt-2 flex-1 text-[14.5px] leading-[1.65] text-secondary sm:text-[15px]">
                    {post.excerpt}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5">
                    <span className="text-[12.5px] text-secondary">{post.author.name}</span>
                    <Link
                      to={`/blog/${post.slug}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-[13.5px] font-semibold text-foreground transition-colors hover:text-accent-text"
                    >
                      <span>Read article</span>
                      <DiagonalArrow />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            !showFeaturedBanner && (
              <div className="mx-auto max-w-xl rounded-[14px] border border-line bg-surface p-6 text-center sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-text">
                  {selectedCategory === 'All' ? 'No Matches Found' : selectedCategory}
                </p>
                <h2 className="mt-2 font-display text-xl font-bold text-foreground">
                  {query.trim()
                    ? `No published articles match "${query.trim()}".`
                    : `Guides in ${selectedCategory} are currently in editorial review.`}
                </h2>
                <p className="mt-2 text-[14.5px] leading-[1.65] text-secondary">
                  We publish only reviewed, practical guides. Explore our published articles below or reach out directly if you have a specific project question.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All')
                      setQuery('')
                      setPage(1)
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-sm font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
                  >
                    View All Published Articles
                  </button>
                  <Link
                    to="/contact"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    Ask a Question
                  </Link>
                </div>
              </div>
            )
          )}

          {/* Accessible Pagination (Automatically rendered when > 1 page) */}
          {totalPages > 1 && (
            <nav
              aria-label="Blog pagination"
              className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← Previous
              </button>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    aria-current={num === safePage ? 'page' : undefined}
                    onClick={() => setPage(num)}
                    className={`grid h-10 w-10 place-content-center rounded-[8px] text-sm font-semibold transition-colors ${
                      num === safePage
                        ? 'bg-brand text-navy'
                        : 'border border-line text-secondary hover:border-line-strong hover:text-foreground'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next →
              </button>
            </nav>
          )}
        </div>
      </section>

      <CtaSection
        eyebrow="Have a Project Question?"
        heading="Turn practical insights into real business results."
        description="Talk directly with Syed Ahmad Mohayyudin about your website, software, SEO or automation roadmap."
      />
    </>
  )
}

export function BlogPostPage({ liveBlogs = [] }) {
  const { slug } = useParams()
  const [fetchedPost, setFetchedPost] = useState(null)
  const [checkedRemote, setCheckedRemote] = useState(false)

  const matchedPost = useMemo(() => {
    const liveMatch = (liveBlogs || []).find((b) => b.slug === slug)
    if (liveMatch) return normalizeLiveBlogPost(liveMatch)
    return getPublishedPostBySlug(slug) || null
  }, [liveBlogs, slug])

  useEffect(() => {
    if (matchedPost || !slug) return undefined
    let active = true
    fetchPublicBlogBySlug(slug).then((data) => {
      if (!active) return
      setFetchedPost(data ? normalizeLiveBlogPost(data) : null)
      setCheckedRemote(true)
    })
    return () => {
      active = false
    }
  }, [matchedPost, slug])

  const activePost = matchedPost || fetchedPost
  if (!activePost) {
    if (!checkedRemote) {
      return (
        <div className="min-h-[60vh] bg-canvas px-4 pt-32 pb-16 text-center text-secondary">
          Loading article...
        </div>
      )
    }
    return <NotFoundPage />
  }

  return <BlogArticleView key={activePost.slug} post={activePost} />
}

function BlogArticleView({ post }) {
  const { blocks, toc } = useMemo(() => parseMarkdown(post.content), [post.content])
  const relatedPosts = useMemo(() => getRelatedPosts(post, 2), [post])
  const [activeId, setActiveId] = useState(toc[0]?.id || '')
  const [mobileTocOpen, setMobileTocOpen] = useState(false)

  useEffect(() => {
    if (!toc.length || typeof IntersectionObserver === 'undefined') return undefined
    const els = toc.map((t) => document.getElementById(t.id)).filter(Boolean)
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
  }, [toc])

  const articleUrl = post.canonicalUrl || `${brand.website}/blog/${post.slug}`
  const rawOg = post.ogImage || post.coverImage
  const absoluteImage = rawOg
    ? rawOg.startsWith('http')
      ? rawOg
      : `${brand.website}${rawOg}`
    : `${brand.website}/og-image.jpg`

  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.seoDescription || post.excerpt,
      image: absoluteImage,
      articleSection: post.category,
      url: articleUrl,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': articleUrl,
      },
      datePublished: post.publishedAt,
      dateModified: post.updatedAt || post.publishedAt,
      author: {
        '@type': 'Person',
        name: post.author.name,
        jobTitle: post.author.role,
        url: `${brand.website}${post.author.profilePath}`,
      },
      publisher: {
        '@type': 'Organization',
        name: brand.name,
        url: `${brand.website}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${brand.website}/logo-512.png`,
        },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${brand.website}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${brand.website}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: articleUrl },
      ],
    },
  ]

  return (
    <>
      <SEO
        title={post.seoTitle || post.title}
        path={`/blog/${post.slug}`}
        description={post.seoDescription || post.excerpt}
        image={absoluteImage}
        type="article"
        jsonLd={schemas}
      />

      <PageHeader
        breadcrumbs={[
          { label: 'Home', to: '/' },
          { label: 'Blog', to: '/blog' },
          { label: post.title },
        ]}
        eyebrow={`${post.category} · ${post.readTime}`}
        title={post.title}
        description={post.excerpt}
      />

      {/* Author & Dates Strip */}
      <div className="border-b border-line bg-canvas px-4 py-4 sm:px-6 lg:px-8 [html[data-theme='light']_&]:bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4">
          <Link to={post.author.profilePath} className="group inline-flex items-center gap-3">
            <img
              src={post.author.avatar}
              alt={post.author.name}
              width="40"
              height="40"
              className="h-10 w-10 rounded-full object-cover object-top"
            />
            <div className="leading-tight">
              <p className="text-[14px] font-semibold text-foreground transition-colors group-hover:text-accent-text">
                {post.author.name}
              </p>
              <p className="text-[12.5px] text-secondary">
                {post.author.role} · {post.author.location}
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-secondary">
            <span>
              Published{' '}
              <time dateTime={post.publishedAt} className="font-medium text-foreground">
                {formatDisplayDate(post.publishedAt)}
              </time>
            </span>
            {post.updatedAt && (
              <span>
                Updated{' '}
                <time dateTime={post.updatedAt} className="font-medium text-foreground">
                  {formatDisplayDate(post.updatedAt)}
                </time>
              </span>
            )}
            <span className="font-medium text-accent-text">{post.readTime}</span>
          </div>
        </div>
      </div>

      {/* Article Body + Sticky Desktop TOC */}
      <article className="bg-[#0C1526] px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20 [html[data-theme='light']_&]:bg-offwhite">
        <div className="mx-auto w-full max-w-7xl">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-14">
            {/* LEFT: Sticky Desktop TOC & Internal Resource Links */}
            <aside
              aria-label="Article navigation"
              className="hidden lg:sticky lg:top-28 lg:col-span-4 lg:block"
            >
              <div className="space-y-8 border-r border-line pr-8">
                {toc.length > 0 && (
                  <div>
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                      Table of Contents
                    </p>
                    <nav aria-label="Article table of contents" className="mt-4">
                      <ol className="space-y-1.5">
                        {toc.map((item) => {
                          const isActive = activeId === item.id
                          return (
                            <li key={item.id}>
                              <a
                                href={`#${item.id}`}
                                onClick={() => setActiveId(item.id)}
                                className={`block border-l-2 py-1 text-[13.5px] leading-snug transition-colors ${
                                  item.level === 3 ? 'pl-6' : 'pl-3.5'
                                } ${
                                  isActive
                                    ? 'border-brand font-semibold text-foreground'
                                    : 'border-transparent text-secondary hover:border-line-strong hover:text-foreground'
                                }`}
                              >
                                {item.text}
                              </a>
                            </li>
                          )
                        })}
                      </ol>
                    </nav>
                  </div>
                )}

                {post.internalLinks?.length > 0 && (
                  <div className="border-t border-line pt-6">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-secondary">
                      Related Services
                    </p>
                    <ul className="mt-3 space-y-2.5">
                      {post.internalLinks.map((lnk) => (
                        <li key={lnk.to}>
                          <Link
                            to={lnk.to}
                            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-foreground/90 transition-colors hover:text-accent-text"
                          >
                            <span>{lnk.label}</span>
                            <DiagonalArrow className="h-3 w-3 shrink-0 text-secondary" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </aside>

            {/* RIGHT: Reading Column */}
            <div className="min-w-0 lg:col-span-8">
              <div className="max-w-[68ch] space-y-8">
                {/* Responsive Hero Image */}
                {post.coverImage && (
                  <div className="overflow-hidden rounded-[14px] bg-navy sm:rounded-[16px]">
                    <img
                      src={post.coverImage}
                      srcSet={post.coverSrcSet || undefined}
                      sizes="(max-width: 1024px) 92vw, 680px"
                      alt={post.coverAlt || post.title}
                      width="1280"
                      height="800"
                      fetchPriority="high"
                      decoding="async"
                      className="aspect-[16/10] w-full object-cover object-top"
                    />
                  </div>
                )}

                {/* Mobile Collapsible TOC */}
                {toc.length > 0 && (
                  <div className="rounded-[12px] border border-line bg-surface lg:hidden">
                    <button
                      type="button"
                      aria-expanded={mobileTocOpen}
                      aria-controls="mobile-article-toc"
                      onClick={() => setMobileTocOpen((v) => !v)}
                      className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left"
                    >
                      <span className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                        Table of Contents ({toc.length})
                      </span>
                      <svg
                        className={`h-4 w-4 text-secondary transition-transform duration-200 ${
                          mobileTocOpen ? 'rotate-180 text-accent-text' : ''
                        }`}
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
                      <nav
                        id="mobile-article-toc"
                        aria-label="Mobile table of contents"
                        className="border-t border-line px-4 py-3"
                      >
                        <ol className="space-y-1">
                          {toc.map((item) => (
                            <li key={item.id}>
                              <a
                                href={`#${item.id}`}
                                onClick={() => setMobileTocOpen(false)}
                                className={`inline-flex min-h-[36px] items-center text-[14px] text-secondary hover:text-foreground ${
                                  item.level === 3 ? 'pl-4' : ''
                                }`}
                              >
                                {item.text}
                              </a>
                            </li>
                          ))}
                        </ol>
                      </nav>
                    )}
                  </div>
                )}

                {/* Structured Content (Supports both Rich HTML from Admin CMS and Markdown) */}
                {post.isHtml ? (
                  <div
                    className="space-y-4 text-[15.5px] leading-[1.78] text-secondary sm:text-[16px] [&_a]:font-medium [&_a]:text-accent-text [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-brand [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-foreground [&_h2]:pt-4 [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:pt-2 [&_h3]:font-display [&_h3]:text-[18px] [&_h3]:font-bold [&_h3]:text-foreground [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6 [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6"
                    dangerouslySetInnerHTML={{ __html: sanitizeBlogHtml(post.content) }}
                  />
                ) : (
                  <div className="space-y-5">
                    {blocks.map((block, idx) => {
                      if (block.type === 'h2') {
                        return (
                          <h2
                            key={block.id}
                            id={block.id}
                            className="scroll-mt-28 pt-4 font-display text-[22px] font-bold leading-snug tracking-[-0.025em] text-foreground first:pt-0 sm:text-[26px]"
                          >
                            {block.text}
                          </h2>
                        )
                      }
                      if (block.type === 'h3') {
                        return (
                          <h3
                            key={block.id}
                            id={block.id}
                            className="scroll-mt-28 pt-2 font-display text-[18px] font-bold leading-snug tracking-[-0.015em] text-foreground sm:text-[20px]"
                          >
                            {block.text}
                          </h3>
                        )
                      }
                      if (block.type === 'quote') {
                        return (
                          <blockquote
                            key={`q-${idx}`}
                            className="border-l-2 border-brand pl-4 text-[15.5px] font-medium leading-[1.7] text-foreground sm:pl-5 sm:text-[16px]"
                          >
                            <InlineMarkdown text={block.text} />
                          </blockquote>
                        )
                      }
                      if (block.type === 'list') {
                        return (
                          <ul key={`ul-${idx}`} className="space-y-2.5 py-1">
                            {block.items.map((item) => (
                              <li
                                key={item}
                                className="flex items-start gap-2.5 text-[15.5px] leading-[1.7] text-secondary"
                              >
                                <span
                                  className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                                  aria-hidden="true"
                                />
                                <span>
                                  <InlineMarkdown text={item} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        )
                      }
                      return (
                        <p key={`p-${idx}`} className="text-[15.5px] leading-[1.78] text-secondary sm:text-[16px]">
                          <InlineMarkdown text={block.text} />
                        </p>
                      )
                    })}
                  </div>
                )}

                {/* Relevant Internal Links Strip */}
                {post.internalLinks?.length > 0 && (
                  <div className="space-y-3 border-t border-line pt-7">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                      Relevant Services &amp; Guides
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {post.internalLinks.map((lnk) => (
                        <Link
                          key={lnk.to}
                          to={lnk.to}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-line bg-surface px-3.5 text-[13.5px] font-medium text-foreground transition-colors hover:border-brand hover:text-accent-text"
                        >
                          <span>{lnk.label}</span>
                          <DiagonalArrow className="h-3.5 w-3.5" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Back Link */}
                <div className="border-t border-line pt-6">
                  <Link
                    to="/blog"
                    className="inline-flex min-h-[44px] items-center text-sm font-semibold text-accent-text transition-colors hover:text-foreground"
                  >
                    ← Back to all articles
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section
          aria-labelledby="related-articles-heading"
          className="border-t border-line bg-canvas px-4 py-12 sm:px-6 sm:py-16 lg:px-8 [html[data-theme='light']_&]:bg-white"
        >
          <div className="mx-auto w-full max-w-7xl space-y-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                  Keep Reading
                </p>
                <h2
                  id="related-articles-heading"
                  className="mt-1.5 font-display text-[clamp(1.5rem,2.6vw,2.15rem)] font-extrabold tracking-[-0.028em] text-foreground"
                >
                  Related articles.
                </h2>
              </div>
              <Link
                to="/blog"
                className="text-sm font-semibold text-accent-text transition-colors hover:text-foreground"
              >
                All Insights →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
              {relatedPosts.map((rel) => (
                <article key={rel.slug} className="group flex flex-col">
                  <Link
                    to={`/blog/${rel.slug}`}
                    className="block aspect-[16/10] overflow-hidden rounded-[14px] bg-navy"
                  >
                    <img
                      src={rel.coverImage}
                      srcSet={rel.coverSrcSet || undefined}
                      sizes="(max-width: 768px) 92vw, 46vw"
                      alt={rel.coverAlt || rel.title}
                      loading="lazy"
                      decoding="async"
                      width="1200"
                      height="750"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="mt-4 flex items-center gap-2.5 text-[12px] font-medium text-secondary">
                    <span className="font-semibold text-accent-text">{rel.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rel.readTime}</span>
                  </div>

                  <h3 className="mt-1.5 font-display text-[19px] font-bold leading-snug tracking-[-0.02em] text-foreground sm:text-[21px]">
                    <Link
                      to={`/blog/${rel.slug}`}
                      className="transition-colors group-hover:text-accent-text"
                    >
                      {rel.title}
                    </Link>
                  </h3>

                  <p className="mt-2 text-[14.5px] leading-[1.6] text-secondary">{rel.excerpt}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Service-Specific CTA */}
      <CtaSection
        eyebrow={post.cta?.eyebrow || 'Work With Us'}
        heading={post.cta?.heading || 'Ready to build something meaningful?'}
        description={
          post.cta?.description ||
          'Tell us about your website, custom software, SEO or automation goals.'
        }
        primaryLabel={post.cta?.primaryLabel || 'Start a Project'}
        preset={post.cta?.preset || null}
      />
    </>
  )
}
