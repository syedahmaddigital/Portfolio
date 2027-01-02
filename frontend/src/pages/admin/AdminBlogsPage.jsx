import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  createAdminBlog,
  deleteAdminBlog,
  updateAdminBlog,
} from '../../api.js'
import { adminMediaApi, broadcastSiteSync, getApiBase } from '../../services/adminCmsApi.js'
import {
  BLOG_CATEGORIES,
  WORD_LIMITS,
  adminInputCls,
  countWords,
  formatAdminDate,
  limitWords,
  prepareImageForUpload,
  wordCountTone,
} from './adminUtils.js'
import RichTextEditor from './blogs/RichTextEditor.jsx'
import { PERMISSIONS, usePermissions } from './permissions/index.js'
import { useModalLock } from './useModalLock.js'

const SITE_ORIGIN = 'https://syedahmad.site'

function slugifyText(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function estimateReadTime(html) {
  const words = String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
  return `${Math.max(1, Math.ceil(words / 200))} min read`
}

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Web Development',
  authorName: 'Syed Ahmad Mohayyudin',
  excerpt: '',
  content: '',
  coverImage: '',
  ogImage: '',
  readingTime: '5 min read',
  seoTitle: '',
  seoDescription: '',
  canonicalUrl: '',
  status: 'draft',
}

export default function AdminBlogsPage() {
  const { token, overview, refreshData, notify, setUploadedAssets } = useOutletContext()
  const { can } = usePermissions()
  const canDeleteBlog = can(PERMISSIONS.BLOGS_DELETE)
  const [searchParams, setSearchParams] = useSearchParams()
  const [editorOpen, setEditorOpen] = useState(() => searchParams.get('new') === '1')
  const [editorTab, setEditorTab] = useState('content') // 'content' | 'seo'
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [slugTouched, setSlugTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploadingField, setUploadingField] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const closeEditor = () => {
    setEditorOpen(false)
    setEditingId('')
    setForm(EMPTY_FORM)
    setSlugTouched(false)
    setEditorTab('content')
    if (searchParams.get('new')) setSearchParams({}, { replace: true })
  }

  useModalLock(editorOpen, closeEditor)
  useModalLock(Boolean(confirmDelete), () => setConfirmDelete(null))

  const openCreate = () => {
    setEditingId('')
    setForm(EMPTY_FORM)
    setSlugTouched(false)
    setEditorTab('content')
    setEditorOpen(true)
  }

  const openEdit = (post) => {
    setEditingId(post.id)
    setForm({
      title: post.title || '',
      slug: post.slug || '',
      category: post.category || 'Web Development',
      authorName: post.authorName || 'Syed Ahmad Mohayyudin',
      excerpt: post.excerpt || '',
      content: post.content || '',
      coverImage: post.coverImage || '',
      ogImage: post.ogImage || '',
      readingTime: post.readingTime || '5 min read',
      seoTitle: post.seoTitle || '',
      seoDescription: post.seoDescription || '',
      canonicalUrl: post.canonicalUrl || '',
      status: post.status || 'draft',
    })
    setSlugTouched(true)
    setEditorTab('content')
    setEditorOpen(true)
  }

  const handleImageUpload = async (field, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 10 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 10 MB.')
      return
    }
    setUploadingField(field)
    try {
      const dataUrl = await prepareImageForUpload(file, field === 'ogImage' ? 1200 : 1600)
      const res = await adminMediaApi.upload(token, {
        file: dataUrl,
        folder: 'syed-ahmad-digital/blogs',
        originalName: file.name,
        altText: form.title || file.name,
      })
      setForm((prev) => ({ ...prev, [field]: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', field === 'ogImage' ? 'Open Graph image uploaded.' : 'Featured image uploaded.')
    } catch (err) {
      notify('error', err.message || 'Image upload failed.')
    } finally {
      setUploadingField('')
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token || busy) return
    if (form.title.trim().length < 3) {
      notify('error', 'Blog title must be at least 3 characters.')
      return
    }
    setBusy(true)
    try {
      const finalSlug = slugifyText(form.slug || form.title)
      const payload = {
        ...form,
        slug: finalSlug,
        readingTime: form.readingTime?.trim() || estimateReadTime(form.content),
        canonicalUrl: form.canonicalUrl.trim() || `${SITE_ORIGIN}/blog/${finalSlug}`,
      }

      if (editingId) {
        const res = await updateAdminBlog(token, editingId, payload)
        notify('ok', `Saved "${res.blog.title}". Sitemap updated automatically.`)
      } else {
        const res = await createAdminBlog(token, payload)
        notify(
          'ok',
          res.blog.status === 'published'
            ? `Published "${res.blog.title}" and added to sitemap.xml.`
            : `Saved draft "${res.blog.title}".`,
        )
      }
      broadcastSiteSync('sa-blogs-sync')
      closeEditor()
      await refreshData()
    } catch (err) {
      notify('error', err.message || 'Could not save blog post.')
    } finally {
      setBusy(false)
    }
  }

  const handleToggleStatus = async (post) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published'
    try {
      await updateAdminBlog(token, post.id, { status: nextStatus })
      broadcastSiteSync('sa-blogs-sync')
      await refreshData()
      notify(
        'ok',
        nextStatus === 'published'
          ? `Published "${post.title}" — sitemap.xml updated.`
          : `Moved "${post.title}" to drafts.`,
      )
    } catch (err) {
      notify('error', err.message || 'Could not update blog status.')
    }
  }

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return
    try {
      await deleteAdminBlog(token, confirmDelete.id)
      broadcastSiteSync('sa-blogs-sync')
      setConfirmDelete(null)
      await refreshData()
      notify('ok', `Deleted "${confirmDelete.title}".`)
    } catch (err) {
      notify('error', err.message || 'Could not delete blog.')
    }
  }

  const allBlogs = useMemo(() => overview?.blogs || [], [overview?.blogs])
  const publishedCount = useMemo(
    () => allBlogs.filter((b) => b.status === 'published').length,
    [allBlogs],
  )
  const draftCount = allBlogs.length - publishedCount

  const filteredBlogs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allBlogs.filter((b) => {
      if (filterStatus !== 'all' && b.status !== filterStatus) return false
      if (filterCategory !== 'all' && b.category !== filterCategory) return false
      if (
        q &&
        !b.title.toLowerCase().includes(q) &&
        !(b.slug || '').toLowerCase().includes(q) &&
        !(b.authorName || '').toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [allBlogs, search, filterStatus, filterCategory])

  const effectiveSlug = slugifyText(form.slug || form.title) || 'article-slug'
  const effectiveSeoTitle = form.seoTitle.trim() || form.title.trim() || 'Article SEO Title'
  const effectiveSeoDesc =
    form.seoDescription.trim() || form.excerpt.trim() || 'Add a compelling meta description for search results.'
  const effectiveCanonical = form.canonicalUrl.trim() || `${SITE_ORIGIN}/blog/${effectiveSlug}`
  const sitemapUrl = `${getApiBase()}/sitemap.xml`

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[14px] text-secondary">
            Publish rich-text SEO articles with custom metadata, Open Graph imagery, and automatic XML sitemap updates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={sitemapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-line-strong px-3.5 text-[13px] font-medium text-foreground hover:bg-surface"
          >
            Live Sitemap.xml ↗
          </a>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2]"
          >
            + Write Blog
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Total Articles</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-foreground tabular-nums">{allBlogs.length}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Published</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-emerald-400 tabular-nums">{publishedCount}</p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-secondary">Drafts</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-secondary tabular-nums">{draftCount}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles by title, slug, or author..."
            className={adminInputCls}
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className={adminInputCls}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {BLOG_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className={adminInputCls}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* List */}
      {!filteredBlogs.length ? (
        <div className="rounded-[14px] border border-line bg-surface p-8 text-center text-[14.5px] text-secondary">
          {allBlogs.length === 0 ? (
            <>
              No blog articles saved yet. Click <strong className="text-foreground">+ Write Blog</strong> to create your first SEO article.
            </>
          ) : (
            'No articles match your current search or filters.'
          )}
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-surface">
          {filteredBlogs.map((post) => (
            <li key={post.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                {post.coverImage ? (
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="hidden h-16 w-24 shrink-0 rounded-[9px] border border-line object-cover sm:block"
                  />
                ) : (
                  <div className="hidden h-16 w-24 shrink-0 place-content-center rounded-[9px] border border-dashed border-line bg-canvas text-[11px] text-secondary sm:grid">
                    No Cover
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wide">
                    <span className="text-accent-text">{post.category}</span>
                    <span
                      className={`rounded border px-1.5 py-0.5 ${
                        post.status === 'published'
                          ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                          : 'border-line bg-canvas text-secondary'
                      }`}
                    >
                      {post.status}
                    </span>
                    <span className="font-normal normal-case text-secondary">
                      {post.authorName || 'Syed Ahmad Mohayyudin'} · {post.readingTime}
                    </span>
                  </div>

                  <h3 className="mt-1 font-display text-[16.5px] font-bold text-foreground">
                    {post.title}
                  </h3>

                  <p className="mt-0.5 truncate text-[12px] text-secondary">
                    /blog/{post.slug} · Updated {formatAdminDate(post.updatedAt || post.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5 text-[13px] font-medium">
                {post.status === 'published' && (
                  <a
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-[8px] border border-line px-2.5 py-1.5 text-secondary hover:border-line-strong hover:text-foreground"
                  >
                    View ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleStatus(post)}
                  className="rounded-[8px] border border-line-strong px-3 py-1.5 text-foreground hover:border-brand hover:text-accent-text"
                >
                  {post.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(post)}
                  className="rounded-[8px] border border-line px-3 py-1.5 text-accent-text hover:border-brand"
                >
                  Edit
                </button>
                {canDeleteBlog && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(post)}
                    className="rounded-[8px] border border-line px-2.5 py-1.5 text-rose-400 hover:border-rose-400/50 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* RICH BLOG & SEO EDITOR MODAL */}
      {editorOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="blog-editor-title"
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#080F1C]/80 p-3 backdrop-blur-md sm:p-5"
            onClick={closeEditor}
          >
            <form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[16px] border border-line bg-surface shadow-[0_32px_90px_rgba(0,0,0,0.55)]"
            >
              {/* Fixed Header */}
              <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <h2 id="blog-editor-title" className="font-display text-[18px] font-bold text-foreground">
                    {editingId ? 'Edit Blog Article' : 'Write New Blog Article'}
                  </h2>
                  <p className="text-[12.5px] text-secondary">
                    Rich formatting, featured media, Open Graph tags, and automatic XML sitemap indexing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeEditor}
                  aria-label="Close blog editor"
                  className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
                >
                  ✕
                </button>
              </div>

              {/* Fixed Tabs */}
              <div className="flex shrink-0 items-center gap-2 border-b border-line bg-canvas/40 px-5 py-2.5">
                <button
                  type="button"
                  onClick={() => setEditorTab('content')}
                  className={`min-h-[34px] rounded-[8px] px-3 text-[12.5px] font-semibold ${
                    editorTab === 'content' ? 'bg-brand text-navy' : 'text-secondary hover:text-foreground'
                  }`}
                >
                  01 Article &amp; Media
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('seo')}
                  className={`min-h-[34px] rounded-[8px] px-3 text-[12.5px] font-semibold ${
                    editorTab === 'seo' ? 'bg-brand text-navy' : 'text-secondary hover:text-foreground'
                  }`}
                >
                  02 SEO, Slug &amp; Open Graph
                </button>
              </div>

              {/* Scrollable Body */}
              <div data-lenis-prevent className="admin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
                {editorTab === 'content' ? (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label htmlFor="blog-title" className="mb-1 block text-[13px] font-medium text-foreground">
                          Article Title *
                        </label>
                        <input
                          id="blog-title"
                          type="text"
                          required
                          value={form.title}
                          onChange={(e) => {
                            const val = e.target.value
                            setForm((f) => ({
                              ...f,
                              title: val,
                              ...(slugTouched ? {} : { slug: slugifyText(val) }),
                            }))
                          }}
                          placeholder="e.g. How AI Automation Simplifies Small Business Leads"
                          className={adminInputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="blog-cat" className="mb-1 block text-[13px] font-medium text-foreground">
                          Category
                        </label>
                        <select
                          id="blog-cat"
                          value={form.category}
                          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                          className={adminInputCls}
                        >
                          {BLOG_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="blog-author" className="mb-1 block text-[13px] font-medium text-foreground">
                          Author Name
                        </label>
                        <input
                          id="blog-author"
                          type="text"
                          value={form.authorName}
                          onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))}
                          placeholder="Syed Ahmad Mohayyudin"
                          className={adminInputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="blog-status" className="mb-1 block text-[13px] font-medium text-foreground">
                          Publication Status
                        </label>
                        <select
                          id="blog-status"
                          value={form.status}
                          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                          className={adminInputCls}
                        >
                          <option value="draft">Draft (Unpublished)</option>
                          <option value="published">Published (Live + Sitemap)</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="blog-read" className="mb-1 block text-[13px] font-medium text-foreground">
                          Reading Time
                        </label>
                        <input
                          id="blog-read"
                          type="text"
                          value={form.readingTime}
                          onChange={(e) => setForm((f) => ({ ...f, readingTime: e.target.value }))}
                          placeholder="5 min read"
                          className={adminInputCls}
                        />
                      </div>

                      {/* Featured Image Upload */}
                      <div className="sm:col-span-2">
                        <span className="mb-1 block text-[13px] font-medium text-foreground">
                          Featured Image (WebP optimized)
                        </span>
                        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line-strong bg-canvas p-3">
                          {form.coverImage ? (
                            <img
                              src={form.coverImage}
                              alt="Featured preview"
                              className="h-14 w-24 shrink-0 rounded-[7px] border border-line object-cover"
                            />
                          ) : (
                            <div className="grid h-14 w-24 shrink-0 place-content-center rounded-[7px] border border-dashed border-line-strong bg-surface text-[11px] text-secondary">
                              16:9 Cover
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] bg-brand px-3.5 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2]">
                              <span>
                                {uploadingField === 'coverImage'
                                  ? 'Uploading...'
                                  : form.coverImage
                                    ? 'Change Featured Image'
                                    : 'Upload Featured Image'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={Boolean(uploadingField)}
                                onChange={(e) => handleImageUpload('coverImage', e)}
                                className="sr-only"
                              />
                            </label>
                            {form.coverImage && (
                              <button
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, coverImage: '' }))}
                                className="h-[36px] rounded-[8px] border border-line px-3 text-[12px] font-medium text-rose-400 hover:bg-rose-500/10"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label htmlFor="blog-excerpt" className="text-[13px] font-medium text-foreground">
                          Short Excerpt
                        </label>
                        <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.excerpt), WORD_LIMITS.blogExcerpt)}`}>
                          {countWords(form.excerpt)} / {WORD_LIMITS.blogExcerpt} words
                        </span>
                      </div>
                      <textarea
                        id="blog-excerpt"
                        rows={2}
                        value={form.excerpt}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, excerpt: limitWords(e.target.value, WORD_LIMITS.blogExcerpt) }))
                        }
                        placeholder="Concise summary shown on blog cards and feeds..."
                        className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[13px] font-medium text-foreground">
                        Rich Text Article Content
                      </label>
                      <RichTextEditor
                        value={form.content}
                        onChange={(html) =>
                          setForm((f) => ({
                            ...f,
                            content: html,
                            readingTime: estimateReadTime(html),
                          }))
                        }
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    {/* Live Google SERP Preview */}
                    <div className="rounded-[12px] border border-line bg-canvas p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                        Search Engine Preview
                      </p>
                      <p className="mt-1.5 truncate text-[12.5px] text-emerald-400">
                        {effectiveCanonical}
                      </p>
                      <p className="mt-0.5 line-clamp-1 font-display text-[17px] font-bold text-accent-text">
                        {effectiveSeoTitle}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[13px] text-secondary">
                        {effectiveSeoDesc}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="blog-slug" className="mb-1 block text-[13px] font-medium text-foreground">
                          URL Slug
                        </label>
                        <div className="flex overflow-hidden rounded-[10px] border border-line-strong bg-canvas focus-within:border-brand">
                          <span className="flex items-center border-r border-line px-3 text-[13px] text-secondary">
                            /blog/
                          </span>
                          <input
                            id="blog-slug"
                            type="text"
                            value={form.slug}
                            onChange={(e) => {
                              setSlugTouched(true)
                              setForm((f) => ({ ...f, slug: slugifyText(e.target.value) }))
                            }}
                            placeholder="my-article-slug"
                            className="h-[44px] w-full bg-transparent px-3 text-[14px] text-foreground outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="blog-canonical" className="mb-1 block text-[13px] font-medium text-foreground">
                          Canonical URL
                        </label>
                        <input
                          id="blog-canonical"
                          type="url"
                          value={form.canonicalUrl}
                          onChange={(e) => setForm((f) => ({ ...f, canonicalUrl: e.target.value }))}
                          placeholder={`${SITE_ORIGIN}/blog/${effectiveSlug}`}
                          className={adminInputCls}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="mb-1 flex items-center justify-between">
                          <label htmlFor="blog-seo-title" className="text-[13px] font-medium text-foreground">
                            SEO Title
                          </label>
                          <span className={`text-[11.5px] tabular-nums ${form.seoTitle.length > 65 ? 'text-amber-400' : 'text-secondary'}`}>
                            {form.seoTitle.length} / 60 chars
                          </span>
                        </div>
                        <input
                          id="blog-seo-title"
                          type="text"
                          value={form.seoTitle}
                          onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                          placeholder="Leave blank to use Article Title"
                          className={adminInputCls}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="mb-1 flex items-center justify-between">
                          <label htmlFor="blog-seo-desc" className="text-[13px] font-medium text-foreground">
                            Meta Description
                          </label>
                          <span className={`text-[11.5px] tabular-nums ${form.seoDescription.length > 160 ? 'text-amber-400' : 'text-secondary'}`}>
                            {form.seoDescription.length} / 160 chars
                          </span>
                        </div>
                        <textarea
                          id="blog-seo-desc"
                          rows={3}
                          value={form.seoDescription}
                          onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
                          placeholder="Leave blank to use Short Excerpt"
                          className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
                        />
                      </div>

                      {/* Open Graph Image */}
                      <div className="sm:col-span-2">
                        <span className="mb-1 block text-[13px] font-medium text-foreground">
                          Open Graph Social Share Image (1200×630 recommended)
                        </span>
                        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line-strong bg-canvas p-3">
                          {form.ogImage || form.coverImage ? (
                            <img
                              src={form.ogImage || form.coverImage}
                              alt="Open Graph preview"
                              className="h-14 w-24 shrink-0 rounded-[7px] border border-line object-cover"
                            />
                          ) : (
                            <div className="grid h-14 w-24 shrink-0 place-content-center rounded-[7px] border border-dashed border-line-strong bg-surface text-[11px] text-secondary">
                              OG Image
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] border border-line-strong bg-surface px-3.5 text-[12.5px] font-semibold text-foreground hover:border-brand">
                              <span>
                                {uploadingField === 'ogImage'
                                  ? 'Uploading...'
                                  : form.ogImage
                                    ? 'Change OG Image'
                                    : 'Upload Custom OG Image'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={Boolean(uploadingField)}
                                onChange={(e) => handleImageUpload('ogImage', e)}
                                className="sr-only"
                              />
                            </label>
                            {form.ogImage && (
                              <button
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, ogImage: '' }))}
                                className="h-[36px] rounded-[8px] border border-line px-3 text-[12px] text-rose-400"
                              >
                                Use Featured Image Instead
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Fixed Footer */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/40 px-5 py-3.5">
                <span className="text-[12px] text-secondary">
                  Published posts automatically appear in <code className="text-accent-text">/sitemap.xml</code>
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={closeEditor}
                    className="min-h-[40px] rounded-[10px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[40px] rounded-[10px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
                  >
                    {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Save Article'}
                  </button>
                </div>
              </div>
            </form>
          </div>,
          document.body,
        )}

      {/* Delete Confirmation Dialog */}
      {confirmDelete &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
            onClick={() => setConfirmDelete(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-[14px] border border-line bg-surface p-5 shadow-2xl"
            >
              <h3 className="font-display text-[17px] font-bold text-foreground">Delete Blog Article?</h3>
              <p className="text-[14px] text-secondary">
                Are you sure you want to permanently delete <strong className="text-foreground">{confirmDelete.title}</strong>? It will also be removed from your sitemap.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="min-h-[40px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="min-h-[40px] rounded-[9px] bg-rose-500 px-4 text-[13.5px] font-semibold text-white hover:bg-rose-600"
                >
                  Delete Permanently
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
