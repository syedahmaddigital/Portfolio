import { useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  createAdminProject,
  deleteAdminProject,
  updateAdminProject,
  uploadAdminImage,
} from '../../api.js'
import {
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  adminInputCls,
  readFileAsDataUrl,
} from './adminUtils.js'

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Websites',
  industry: '',
  projectType: 'Client Work',
  year: String(new Date().getFullYear()),
  coverImage: '',
  shortDescription: '',
  goal: '',
  result: '',
  live: '',
  deliverables: '',
  tags: '',
  featured: true,
}

export default function AdminProjectsPage() {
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

  const openEdit = (proj) => {
    setEditingId(proj.id)
    setForm({
      title: proj.title || '',
      slug: proj.slug || '',
      category: proj.category || 'Websites',
      industry: proj.industry || '',
      projectType: proj.projectType || 'Client Work',
      year: proj.year || String(new Date().getFullYear()),
      coverImage: proj.coverImage || '',
      shortDescription: proj.shortDescription || '',
      goal: proj.goal || '',
      result: proj.result || '',
      live: proj.live || '',
      deliverables: (proj.deliverables || []).join('\n'),
      tags: (proj.tags || []).join(', '),
      featured: Boolean(proj.featured),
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
      const res = await uploadAdminImage(token, { file: dataUrl, folder: 'syed-ahmad-digital/projects' })
      setForm((prev) => ({ ...prev, coverImage: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', 'Cover image uploaded to Cloudinary.')
    } catch (err) {
      notify('error', err.message || 'Cloudinary upload failed.')
    } finally {
      setUploadingCover(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token || busy) return
    if (!form.title.trim()) {
      notify('error', 'Project title is required.')
      return
    }
    setBusy(true)
    try {
      if (editingId) {
        const res = await updateAdminProject(token, editingId, form)
        notify('ok', `Updated "${res.project.title}".`)
      } else {
        const res = await createAdminProject(token, form)
        notify('ok', `Added "${res.project.title}" to MongoDB Atlas.`)
      }
      closeEditor()
      await refreshData()
    } catch (err) {
      notify('error', err.message || 'Could not save project.')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (proj) => {
    try {
      await deleteAdminProject(token, proj.id)
      await refreshData()
      notify('ok', `Deleted "${proj.title}".`)
    } catch (err) {
      notify('error', err.message || 'Could not delete project.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-secondary">
          Manage portfolio entries stored in MongoDB Atlas with Cloudinary image uploads.
        </p>
        <button
          type="button"
          onClick={() => (editorOpen && !editingId ? closeEditor() : openCreate())}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
        >
          <span>{editorOpen ? 'Close Form' : '+ Add Project'}</span>
        </button>
      </div>

      {editorOpen && (
        <form onSubmit={handleSave} className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <h2 className="font-display text-[18px] font-bold text-foreground">
            {editingId ? 'Edit Project' : 'Create New Project'}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-title" className="mb-1 block text-[13px] font-medium text-foreground">
                Project Title *
              </label>
              <input
                id="proj-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Apex Dental Clinic"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="proj-category" className="mb-1 block text-[13px] font-medium text-foreground">
                Category
              </label>
              <select
                id="proj-category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className={adminInputCls}
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-industry" className="mb-1 block text-[13px] font-medium text-foreground">
                Industry
              </label>
              <input
                id="proj-industry"
                type="text"
                value={form.industry}
                onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
                placeholder="e.g. Healthcare & Dental"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="proj-type" className="mb-1 block text-[13px] font-medium text-foreground">
                Project Type
              </label>
              <select
                id="proj-type"
                value={form.projectType}
                onChange={(e) => setForm((f) => ({ ...f, projectType: e.target.value }))}
                className={adminInputCls}
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-live" className="mb-1 block text-[13px] font-medium text-foreground">
                Live Website URL
              </label>
              <input
                id="proj-live"
                type="url"
                value={form.live}
                onChange={(e) => setForm((f) => ({ ...f, live: e.target.value }))}
                placeholder="https://example.com"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="proj-cover" className="mb-1 block text-[13px] font-medium text-foreground">
                Cover Image URL (or Upload to Cloudinary)
              </label>
              <div className="flex gap-2">
                <input
                  id="proj-cover"
                  type="text"
                  value={form.coverImage}
                  onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
                  placeholder="https://res.cloudinary.com/..."
                  className={adminInputCls}
                />
                <label className="inline-flex h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-accent-text hover:bg-canvas">
                  <span>{uploadingCover ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingCover}
                    onChange={handleCoverUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          {form.coverImage && (
            <div className="overflow-hidden rounded-[10px] border border-line bg-canvas p-2">
              <img
                src={form.coverImage}
                alt="Project cover preview"
                className="h-36 w-auto rounded-[8px] object-cover"
              />
            </div>
          )}

          <div>
            <label htmlFor="proj-desc" className="mb-1 block text-[13px] font-medium text-foreground">
              Short Description
            </label>
            <textarea
              id="proj-desc"
              rows={2}
              value={form.shortDescription}
              onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              placeholder="Concise summary shown on portfolio cards..."
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[15px] text-foreground outline-none focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-deliverables" className="mb-1 block text-[13px] font-medium text-foreground">
                Deliverables (one per line)
              </label>
              <textarea
                id="proj-deliverables"
                rows={3}
                value={form.deliverables}
                onChange={(e) => setForm((f) => ({ ...f, deliverables: e.target.value }))}
                placeholder="Responsive UI&#10;MERN Backend API"
                className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14px] text-foreground outline-none focus:border-brand"
              />
            </div>

            <div>
              <label htmlFor="proj-tags" className="mb-1 block text-[13px] font-medium text-foreground">
                Tags (comma-separated)
              </label>
              <input
                id="proj-tags"
                type="text"
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                placeholder="React, Node.js, MongoDB"
                className={adminInputCls}
              />

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-[14px] font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>Feature on Homepage</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
            >
              {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(overview?.projects || []).map((proj) => (
          <article
            key={proj.id}
            className="flex flex-col justify-between overflow-hidden rounded-[14px] border border-line bg-surface"
          >
            <div>
              <div className="aspect-[16/10] w-full overflow-hidden bg-navy">
                {proj.coverImage ? (
                  <img
                    src={proj.coverImage}
                    alt={proj.title}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="grid h-full place-content-center text-xs text-secondary">
                    No cover image
                  </div>
                )}
              </div>
              <div className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold uppercase tracking-wide">
                  <span className="text-accent-text">{proj.category}</span>
                  {proj.featured && <span className="text-emerald-400">Featured</span>}
                </div>
                <h3 className="font-display text-[17px] font-bold text-foreground">
                  {proj.title}
                </h3>
                <p className="line-clamp-2 text-[13.5px] text-secondary">
                  {proj.shortDescription || proj.goal || proj.industry}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] font-medium">
              <button
                type="button"
                onClick={() => openEdit(proj)}
                className="text-accent-text hover:underline"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(proj)}
                className="text-rose-400 hover:underline [html[data-theme='light']_&]:text-rose-700"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
