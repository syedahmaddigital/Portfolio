import { useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  createAdminBlog,
  deleteAdminBlog,
  updateAdminBlog,
  uploadAdminImage,
} from '../../api.js'
import {
  BLOG_CATEGORIES,
  WORD_LIMITS,
  adminInputCls,
  countWords,
  limitWords,
  readFileAsDataUrl,
  wordCountTone,
} from './adminUtils.js'

const EMPTY_FORM = {
  title: '',
  category: 'Web Development',
  excerpt: '',
  content: '',
  coverImage: '',
  readingTime: '5 min read',
  status: 'draft',
}

export default function AdminBlogsPage() {
  const { token, overview, refreshData, notify, setUploadedAssets } = useOutletContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const [editorOpen, setEditorOpen] = useState(() => searchParams.get('new') === '1')
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)

  const openCreate = () => {
    setEditingId('')
    setForm(EMPTY_FORM)
    setEditorOpen(true)
  }

  const closeEditor = () => {
    setEditorOpen(false)
    setEditingId('')
    setForm(EMPTY_FORM)
    if (searchParams.get('new')) setSearchParams({}, { replace: true })
  }

  const openEdit = (post) => {
    setEditingId(post.id)
    setForm({
      title: post.title || '',
      category: post.category || 'Web Development',
      excerpt: post.excerpt || '',
      content: post.content || '',
      coverImage: post.coverImage || '',
      readingTime: post.readingTime || '5 min read',
      status: post.status || 'draft',
    })
    setEditorOpen(true)
  }

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 5 MB.')
      return
    }
    setUploadingCover(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const res = await uploadAdminImage(token, { file: dataUrl, folder: 'syed-ahmad-digital/blogs' })
      setForm((prev) => ({ ...prev, coverImage: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', 'Blog cover uploaded.')
    } catch (err) {
      notify('error', err.message || 'Image upload failed.')
    } finally {
      setUploadingCover(false)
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
      if (editingId) {
        const res = await updateAdminBlog(token, editingId, form)
        notify('ok', `Updated blog "${res.blog.title}".`)
      } else {
        const res = await createAdminBlog(token, form)
        notify(
          'ok',
          res.blog.status === 'published'
            ? `Published "${res.blog.title}".`
            : `Saved draft "${res.blog.title}".`,
        )
      }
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
      await refreshData()
      notify('ok', nextStatus === 'published' ? `Published "${post.title}".` : `Moved "${post.title}" to drafts.`)
    } catch (err) {
      notify('error', err.message || 'Could not update blog status.')
    }
  }

  const handleDelete = async (post) => {
    try {
      await deleteAdminBlog(token, post.id)
      await refreshData()
      notify('ok', `Deleted "${post.title}".`)
    } catch (err) {
      notify('error', err.message || 'Could not delete blog.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-secondary">
          Write drafts and publish SEO articles for your agency blog.
        </p>
        <button
          type="button"
          onClick={() => (editorOpen && !editingId ? closeEditor() : openCreate())}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
        >
          <span>{editorOpen ? 'Close Editor' : '+ Write Blog'}</span>
        </button>
      </div>

      {editorOpen && (
        <form onSubmit={handleSave} className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <h2 className="font-display text-[18px] font-bold text-foreground">
            {editingId ? 'Edit Blog Article' : 'Write New Blog Article'}
          </h2>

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
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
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
                <option value="published">Published (Live)</option>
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

            <div>
              <span className="mb-1 block text-[13px] font-medium text-foreground">
                Cover Image
              </span>
              <div className="flex items-center gap-3 rounded-[10px] border border-line-strong bg-canvas p-2.5">
                {form.coverImage ? (
                  <img
                    src={form.coverImage}
                    alt="Blog cover preview"
                    className="h-12 w-18 shrink-0 rounded-[7px] border border-line object-cover"
                  />
                ) : (
                  <div className="grid h-12 w-16 shrink-0 place-content-center rounded-[7px] border border-dashed border-line-strong bg-surface text-[11px] text-secondary">
                    Cover
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] bg-brand px-3 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2]">
                    <span>{uploadingCover ? 'Uploading...' : form.coverImage ? 'Change Cover' : 'Upload Cover'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingCover}
                      onChange={handleCoverUpload}
                      className="sr-only"
                    />
                  </label>
                  {form.coverImage && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, coverImage: '' }))}
                      className="h-[36px] rounded-[8px] border border-line px-2.5 text-[12px] font-medium text-rose-400 hover:bg-rose-500/10"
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
              placeholder="Brief summary for search results and blog cards..."
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="blog-content" className="text-[13px] font-medium text-foreground">
                Article Content
              </label>
              <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.content), WORD_LIMITS.blogContent)}`}>
                {countWords(form.content)} / {WORD_LIMITS.blogContent} words
              </span>
            </div>
            <textarea
              id="blog-content"
              rows={6}
              value={form.content}
              onChange={(e) =>
                setForm((f) => ({ ...f, content: limitWords(e.target.value, WORD_LIMITS.blogContent) }))
              }
              placeholder="Write your article body here..."
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] leading-relaxed text-foreground outline-none focus:border-brand"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
            >
              {busy ? 'Saving...' : editingId ? 'Save Article' : 'Create Article'}
            </button>
            <button
              type="button"
              onClick={closeEditor}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-4 text-[14px] font-medium text-secondary hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!overview?.blogs?.length ? (
        <div className="rounded-[14px] border border-line bg-surface p-8 text-center text-[14.5px] text-secondary">
          No blogs saved yet. Click <strong className="text-foreground">+ Write Blog</strong> to create your first article.
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-surface">
          {overview.blogs.map((post) => (
            <li key={post.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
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
                  <span className="font-normal text-secondary">{post.readingTime}</span>
                </div>
                <h3 className="mt-1 font-display text-[17px] font-bold text-foreground">
                  {post.title}
                </h3>
                {post.excerpt && (
                  <p className="mt-1 line-clamp-2 text-[13.5px] text-secondary">{post.excerpt}</p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3 text-[13px] font-medium">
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
                  className="text-accent-text hover:underline"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(post)}
                  className="text-rose-400 hover:underline [html[data-theme='light']_&]:text-rose-700"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
