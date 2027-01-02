import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { adminProjectsApi } from '../../services/adminProjectsApi.js'
import {
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  formatAdminDate,
  readFileAsDataUrl,
} from './adminUtils.js'
import { PERMISSIONS, ProtectedAction, usePermissions } from './permissions/index.js'
import ProjectActionMenu from './projects/ProjectActionMenu.jsx'
import {
  ConfirmDialog,
  ProjectFormModal,
  ProjectPreviewModal,
} from './projects/ProjectModals.jsx'

const EMPTY_FORM = {
  title: '',
  clientName: '',
  slug: '',
  category: 'Websites',
  industry: '',
  projectType: 'Client',
  status: 'published',
  completionDate: '',
  year: String(new Date().getFullYear()),
  coverImage: '',
  desktopImage: '',
  mobileImage: '',
  gallery: [],
  technologies: [],
  shortDescription: '',
  fullDescription: '',
  challenge: '',
  solution: '',
  result: '',
  deliverables: '',
  live: '',
  seoTitle: '',
  seoDescription: '',
  featured: true,
  showInHeroSlider: false,
  order: 0,
}

function broadcastProjectsSync() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem('sa-projects-sync', String(Date.now()))
  } catch {
    // Ignore storage quota / private mode restrictions
  }
  window.dispatchEvent(new Event('sa-projects-sync'))
}

const selectCls =
  'h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none transition-colors focus:border-brand'

function formatShortDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}

function projectStatusBadge(status) {
  switch (status) {
    case 'published':
      return 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    case 'draft':
      return 'border-amber-400/35 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
    case 'archived':
      return 'border-line-strong bg-canvas text-secondary'
    default:
      return 'border-line bg-canvas text-secondary'
  }
}

function TableIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M2 4h12M2 8h12M2 12h12" />
    </svg>
  )
}

function GridIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </svg>
  )
}

function GripIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="5.5" cy="3.5" r="1.15" />
      <circle cx="10.5" cy="3.5" r="1.15" />
      <circle cx="5.5" cy="8" r="1.15" />
      <circle cx="10.5" cy="8" r="1.15" />
      <circle cx="5.5" cy="12.5" r="1.15" />
      <circle cx="10.5" cy="12.5" r="1.15" />
    </svg>
  )
}

function PlacementSwitch({ checked, disabled, label, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors disabled:opacity-45 ${
        checked
          ? 'border-brand/50 bg-brand/15 text-accent-text'
          : 'border-line bg-canvas text-secondary hover:border-line-strong hover:text-foreground'
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-brand' : 'bg-line-strong'
        }`}
      >
        <span
          className={`inline-block h-2.5 w-2.5 rounded-full bg-navy transition-transform ${
            checked ? 'translate-x-3' : 'translate-x-0.5'
          }`}
        />
      </span>
      <span>{label}</span>
    </button>
  )
}

function LoadingSkeleton({ viewMode }) {
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading projects">
        {[1, 2, 3].map((n) => (
          <div key={n} className="animate-pulse overflow-hidden rounded-[12px] border border-line bg-surface">
            <div className="aspect-[16/10] w-full bg-canvas-subtle" />
            <div className="space-y-2.5 p-4">
              <div className="h-4 w-2/3 rounded bg-canvas-subtle" />
              <div className="h-3 w-1/2 rounded bg-canvas-subtle" />
              <div className="h-3 w-1/3 rounded bg-canvas-subtle" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-surface" aria-busy="true" aria-label="Loading projects">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="flex animate-pulse items-center gap-4 px-4 py-3.5">
          <div className="h-4 w-4 rounded bg-canvas-subtle" />
          <div className="h-10 w-14 shrink-0 rounded bg-canvas-subtle" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-44 rounded bg-canvas-subtle" />
            <div className="h-3 w-28 rounded bg-canvas-subtle" />
          </div>
          <div className="hidden h-5 w-20 rounded bg-canvas-subtle sm:block" />
          <div className="h-8 w-8 rounded bg-canvas-subtle" />
        </div>
      ))}
    </div>
  )
}

export default function AdminProjectsPage() {
  const { token, refreshData, notify, setUploadedAssets } = useOutletContext()
  const { can } = usePermissions()
  const [searchParams, setSearchParams] = useSearchParams()

  const canArchive = can(PERMISSIONS.PROJECTS_ARCHIVE)
  const canDelete = can(PERMISSIONS.PROJECTS_DELETE)
  const canFeature = can(PERMISSIONS.PROJECTS_FEATURE)
  const canReorderProjects = can(PERMISSIONS.PROJECTS_REORDER)

  // Filter, search, sort & pagination state
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [industry, setIndustry] = useState('all')
  const [status, setStatus] = useState('all')
  const [projectType, setProjectType] = useState('all')
  const [sort, setSort] = useState('order')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [viewMode, setViewMode] = useState('table')

  // Live project records state
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [projects, setProjects] = useState([])
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, archived: 0, featured: 0 })
  const [facets, setFacets] = useState({ industries: [], categories: [], projectTypes: [] })
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalItems: 0, totalPages: 1 })

  // Bulk selection & drag-and-drop state
  const [selectedIds, setSelectedIds] = useState([])
  const [actionBusyId, setActionBusyId] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [draggedId, setDraggedId] = useState('')
  const [dragOverId, setDragOverId] = useState('')
  const [reordering, setReordering] = useState(false)

  // Modals state
  const [formOpen, setFormOpen] = useState(() => searchParams.get('new') === '1')
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [formBusy, setFormBusy] = useState(false)
  const [uploadingField, setUploadingField] = useState('')
  const [previewProject, setPreviewProject] = useState(null)
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    tone: 'default',
    onConfirm: null,
  })

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSearchQuery(searchInput.trim())
      setPage(1)
    }, 220)
    return () => window.clearTimeout(id)
  }, [searchInput])

  const [reloadTick, setReloadTick] = useState(0)

  const loadProjects = useCallback(() => {
    setLoading(true)
    setReloadTick((t) => t + 1)
  }, [])

  useEffect(() => {
    if (!token) return undefined
    let alive = true
    adminProjectsApi
      .list(token, {
        search: searchQuery,
        category,
        industry,
        status,
        projectType,
        sort,
        page,
        limit,
      })
      .then((res) => {
        if (!alive) return
        setFetchError('')
        setProjects(res.projects || [])
        setStats(res.stats || { total: 0, published: 0, draft: 0, archived: 0, featured: 0 })
        setFacets(res.facets || { industries: [], categories: [], projectTypes: [] })
        setPagination(res.pagination || { page: 1, limit, totalItems: 0, totalPages: 1 })
        setSelectedIds((prev) =>
          prev.filter((id) => (res.projects || []).some((p) => p.id === id)),
        )
      })
      .catch((err) => {
        if (!alive) return
        setFetchError(err.message || 'Could not load projects.')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })

    return () => {
      alive = false
    }
  }, [token, searchQuery, category, industry, status, projectType, sort, page, limit, reloadTick])

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      category !== 'all' ||
      industry !== 'all' ||
      status !== 'all' ||
      projectType !== 'all' ||
      sort !== 'order',
  )

  const canReorder =
    canReorderProjects &&
    sort === 'order' &&
    !hasActiveFilters &&
    pagination.page === 1 &&
    projects.length > 1

  const resetFilters = () => {
    setSearchInput('')
    setSearchQuery('')
    setCategory('all')
    setIndustry('all')
    setStatus('all')
    setProjectType('all')
    setSort('order')
    setPage(1)
  }

  const categoryOptions = useMemo(() => {
    const set = new Set([...PROJECT_CATEGORIES, ...(facets.categories || [])])
    return Array.from(set)
  }, [facets.categories])

  const typeOptions = useMemo(() => {
    const set = new Set([...PROJECT_TYPES, ...(facets.projectTypes || [])])
    return Array.from(set)
  }, [facets.projectTypes])

  // Selection helpers
  const allVisibleSelected =
    projects.length > 0 && projects.every((p) => selectedIds.includes(p.id))

  const toggleSelectAll = () => {
    if (allVisibleSelected) setSelectedIds([])
    else setSelectedIds(projects.map((p) => p.id))
  }

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  // Drag & Drop + Button Reordering
  const persistOrder = async (nextList, prevList) => {
    setProjects(nextList)
    setReordering(true)
    try {
      await adminProjectsApi.reorder(
        token,
        nextList.map((item) => item.id),
      )
      broadcastProjectsSync()
      notify('ok', 'Project display order saved.')
      refreshData()
    } catch (err) {
      setProjects(prevList)
      notify('error', err.message || 'Could not save display order.')
    } finally {
      setReordering(false)
    }
  }

  const moveProjectByIndex = (fromIdx, toIdx) => {
    if (!canReorder || reordering || fromIdx === toIdx) return
    if (toIdx < 0 || toIdx >= projects.length) return
    const prevList = [...projects]
    const nextList = [...projects]
    const [moved] = nextList.splice(fromIdx, 1)
    nextList.splice(toIdx, 0, moved)
    persistOrder(nextList, prevList)
  }

  const handleDragStart = (e, id) => {
    if (!canReorder || reordering) return
    setDraggedId(id)
    e.dataTransfer.effectAllowed = 'move'
    try {
      e.dataTransfer.setData('text/plain', id)
    } catch {
      // Some browsers restrict setData in synthetic events
    }
  }

  const handleDragOver = (e, id) => {
    if (!canReorder || !draggedId || draggedId === id) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverId !== id) setDragOverId(id)
  }

  const handleDrop = (e, targetId) => {
    e.preventDefault()
    const sourceId = draggedId || e.dataTransfer.getData('text/plain')
    setDraggedId('')
    setDragOverId('')
    if (!canReorder || !sourceId || sourceId === targetId) return
    const fromIdx = projects.findIndex((p) => p.id === sourceId)
    const toIdx = projects.findIndex((p) => p.id === targetId)
    if (fromIdx === -1 || toIdx === -1) return
    moveProjectByIndex(fromIdx, toIdx)
  }

  const handleDragEnd = () => {
    setDraggedId('')
    setDragOverId('')
  }

  // Form Modal handlers
  const openCreateModal = () => {
    setEditingId('')
    setForm({ ...EMPTY_FORM, featured: canFeature, order: stats.total || 0 })
    setFormOpen(true)
  }

  const openEditModal = (proj) => {
    setEditingId(proj.id)
    setForm({
      title: proj.title || '',
      clientName: proj.clientName || '',
      slug: proj.slug || '',
      category: proj.category || 'Websites',
      industry: proj.industry || '',
      projectType: proj.projectType || 'Client',
      status: proj.status || 'published',
      completionDate: proj.completionDate || '',
      year: proj.year || String(new Date().getFullYear()),
      coverImage: proj.desktopImage || proj.coverImage || '',
      desktopImage: proj.desktopImage || proj.coverImage || '',
      mobileImage: proj.mobileImage || '',
      gallery: Array.isArray(proj.gallery) ? proj.gallery : [],
      technologies:
        Array.isArray(proj.technologies) && proj.technologies.length
          ? proj.technologies
          : Array.isArray(proj.tags)
            ? proj.tags
            : [],
      shortDescription: proj.shortDescription || '',
      fullDescription: proj.fullDescription || proj.workSummary || '',
      challenge: proj.challenge || proj.goal || '',
      solution: proj.solution || '',
      result: proj.result || '',
      deliverables: (proj.deliverables || []).join('\n'),
      live: proj.live || '',
      seoTitle: proj.seoTitle || '',
      seoDescription: proj.seoDescription || '',
      featured: Boolean(proj.featured),
      showInHeroSlider: Boolean(proj.showInHeroSlider),
      order: typeof proj.order === 'number' ? proj.order : 0,
    })
    setFormOpen(true)
  }

  const closeFormModal = () => {
    setFormOpen(false)
    setEditingId('')
    setForm(EMPTY_FORM)
    if (searchParams.get('new')) setSearchParams({}, { replace: true })
  }

  const handleUploadImage = async (e, targetField) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Please select an image smaller than 5 MB.')
      return
    }
    setUploadingField(targetField)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const folder =
        targetField === 'mobile'
          ? 'syed-ahmad-digital/projects/mobile'
          : 'syed-ahmad-digital/projects'
      const res = await adminProjectsApi.uploadImage(token, dataUrl, folder)
      const url = res.media.url
      setForm((prev) =>
        targetField === 'mobile'
          ? { ...prev, mobileImage: url }
          : { ...prev, desktopImage: url, coverImage: url },
      )
      setUploadedAssets((prev) => [res.media, ...prev])
      notify(
        'ok',
        targetField === 'mobile'
          ? 'Mobile screenshot uploaded.'
          : 'Desktop screenshot uploaded.',
      )
    } catch (err) {
      notify('error', err.message || 'Image upload failed.')
    } finally {
      setUploadingField('')
    }
  }

  const handleUploadGallery = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length || !token) return

    const valid = files.filter((f) => f.size <= 5 * 1024 * 1024)
    if (valid.length !== files.length) {
      notify('error', 'Skipped image(s) larger than 5 MB.')
    }
    if (!valid.length) return

    setUploadingField('gallery')
    try {
      const uploadedUrls = []
      for (const file of valid) {
        const dataUrl = await readFileAsDataUrl(file)
        const res = await adminProjectsApi.uploadImage(
          token,
          dataUrl,
          'syed-ahmad-digital/projects/gallery',
        )
        uploadedUrls.push(res.media.url)
        setUploadedAssets((prev) => [res.media, ...prev])
      }
      setForm((prev) => ({
        ...prev,
        gallery: [...(prev.gallery || []), ...uploadedUrls],
      }))
      notify('ok', `Uploaded ${uploadedUrls.length} gallery photo(s).`)
    } catch (err) {
      notify('error', err.message || 'Gallery upload failed.')
    } finally {
      setUploadingField('')
    }
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    if (!token || formBusy) return
    if (form.title.trim().length < 2) {
      notify('error', 'Project name must be at least 2 characters.')
      return
    }
    setFormBusy(true)
    try {
      const payload = {
        ...form,
        coverImage: form.desktopImage || form.coverImage,
        tags: form.technologies,
      }
      if (!canFeature) {
        delete payload.featured
        delete payload.showInHeroSlider
      }
      if (!canReorderProjects) {
        delete payload.order
      }
      if (!canArchive && payload.status === 'archived') {
        payload.status = 'draft'
      }
      if (editingId) {
        const res = await adminProjectsApi.update(token, editingId, payload)
        notify('ok', `Updated "${res.project.title}" — live on website.`)
      } else {
        const res = await adminProjectsApi.create(token, payload)
        notify(
          'ok',
          res.project.status === 'published'
            ? `Published "${res.project.title}" — now live on website.`
            : `Saved "${res.project.title}" as draft.`,
        )
      }
      broadcastProjectsSync()
      closeFormModal()
      await Promise.all([loadProjects(), refreshData()])
    } catch (err) {
      notify('error', err.message || 'Could not save project.')
    } finally {
      setFormBusy(false)
    }
  }

  // Row Actions
  const runRowMutation = async (proj, task, successMessage) => {
    setActionBusyId(proj.id)
    try {
      await task()
      broadcastProjectsSync()
      await Promise.all([loadProjects(), refreshData()])
      notify('ok', successMessage)
    } catch (err) {
      notify('error', err.message || 'Action failed.')
    } finally {
      setActionBusyId('')
    }
  }

  const handleDuplicate = (proj) =>
    runRowMutation(
      proj,
      () => adminProjectsApi.duplicateAsDraft(token, proj.id),
      `Duplicated "${proj.title}" as a draft.`,
    )

  const handleTogglePublish = (proj) => {
    const nextStatus = proj.status === 'published' ? 'draft' : 'published'
    return runRowMutation(
      proj,
      () => adminProjectsApi.patch(token, proj.id, { status: nextStatus }),
      nextStatus === 'published'
        ? `Published "${proj.title}".`
        : `Moved "${proj.title}" to Draft.`,
    )
  }

  const handleToggleHomepage = (proj) => {
    const nextFeatured = !proj.featured
    return runRowMutation(
      proj,
      () => adminProjectsApi.patch(token, proj.id, { featured: nextFeatured }),
      nextFeatured
        ? `Added "${proj.title}" to Homepage.`
        : `Removed "${proj.title}" from Homepage.`,
    )
  }

  const handleToggleHeroSlider = (proj) => {
    const nextHero = !proj.showInHeroSlider
    return runRowMutation(
      proj,
      () => adminProjectsApi.patch(token, proj.id, { showInHeroSlider: nextHero }),
      nextHero
        ? `Added "${proj.title}" to Hero Slider.`
        : `Removed "${proj.title}" from Hero Slider.`,
    )
  }

  const requestArchiveOrRestore = (proj) => {
    const isArchived = proj.status === 'archived'
    setConfirmState({
      open: true,
      title: isArchived ? 'Restore Project to Draft?' : 'Archive Project?',
      description: isArchived
        ? `"${proj.title}" will be moved back to Draft status so you can review and publish it again.`
        : `"${proj.title}" will be archived and removed from public listings, homepage featured cards, and hero slider.`,
      confirmLabel: isArchived ? 'Restore to Draft' : 'Archive Project',
      tone: isArchived ? 'default' : 'danger',
      onConfirm: async () => {
        setBulkBusy(true)
        try {
          await adminProjectsApi.patch(token, proj.id, {
            status: isArchived ? 'draft' : 'archived',
          })
          broadcastProjectsSync()
          setConfirmState((s) => ({ ...s, open: false }))
          await Promise.all([loadProjects(), refreshData()])
          notify(
            'ok',
            isArchived ? `Restored "${proj.title}" to Draft.` : `Archived "${proj.title}".`,
          )
        } catch (err) {
          notify('error', err.message || 'Could not update project status.')
        } finally {
          setBulkBusy(false)
        }
      },
    })
  }

  const requestDeleteProject = (proj) => {
    setConfirmState({
      open: true,
      title: 'Delete Project Permanently?',
      description: `Are you sure you want to permanently delete "${proj.title}"? This action cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      tone: 'danger',
      onConfirm: async () => {
        setBulkBusy(true)
        try {
          await adminProjectsApi.remove(token, proj.id)
          broadcastProjectsSync()
          setConfirmState((s) => ({ ...s, open: false }))
          setSelectedIds((prev) => prev.filter((id) => id !== proj.id))
          await Promise.all([loadProjects(), refreshData()])
          notify('ok', `Deleted "${proj.title}".`)
        } catch (err) {
          notify('error', err.message || 'Could not delete project.')
        } finally {
          setBulkBusy(false)
        }
      },
    })
  }

  const requestBulkAction = (action) => {
    const count = selectedIds.length
    if (!count) return
    const isArchive = action === 'archive'
    setConfirmState({
      open: true,
      title: isArchive ? `Archive ${count} Project(s)?` : `Publish ${count} Project(s)?`,
      description: isArchive
        ? `Selected projects will be moved to Archived status and removed from public pages and homepage placements.`
        : `Selected projects will be set to Published status and become eligible for public portfolio listings.`,
      confirmLabel: isArchive ? 'Archive Selected' : 'Publish Selected',
      tone: isArchive ? 'danger' : 'default',
      onConfirm: async () => {
        setBulkBusy(true)
        try {
          await adminProjectsApi.bulkUpdate(token, { ids: selectedIds, action })
          broadcastProjectsSync()
          setConfirmState((s) => ({ ...s, open: false }))
          setSelectedIds([])
          await Promise.all([loadProjects(), refreshData()])
          notify(
            'ok',
            isArchive ? `Archived ${count} project(s).` : `Published ${count} project(s).`,
          )
        } catch (err) {
          notify('error', err.message || 'Bulk action failed.')
        } finally {
          setBulkBusy(false)
        }
      },
    })
  }

  const rangeStart = pagination.totalItems === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const rangeEnd = Math.min(pagination.page * pagination.limit, pagination.totalItems)

  return (
    <div className="space-y-5">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[22px]">
            Projects
          </h2>
          <p className="mt-0.5 text-[13.5px] text-secondary">
            Manage your portfolio, case studies, homepage visibility, and display order.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Project list layout"
            className="inline-flex rounded-[9px] border border-line bg-surface p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-[12.5px] font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-canvas text-foreground shadow-sm'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              <TableIcon />
              <span>Table</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-[12.5px] font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-canvas text-foreground shadow-sm'
                  : 'text-secondary hover:text-foreground'
              }`}
            >
              <GridIcon />
              <span>Grid</span>
            </button>
          </div>

          <ProtectedAction permission={PERMISSIONS.PROJECTS_WRITE}>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
            >
              <span>+ Add Project</span>
            </button>
          </ProtectedAction>
        </div>
      </div>

      {/* 2. COMPACT STATISTICS */}
      <section aria-label="Project statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
            Total Projects
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.total}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
            Published Projects
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.published}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-400 [html[data-theme='light']_&]:text-amber-700">
            Draft Projects
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.draft}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
            Featured Projects
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.featured}
          </p>
        </div>
      </section>

      {/* 3. SEARCH AND FILTERS TOOLBAR */}
      <section aria-label="Search and filter projects" className="space-y-3 rounded-[12px] border border-line bg-surface p-3.5 sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="proj-search" className="sr-only">
              Search by project name or client
            </label>
            <input
              id="proj-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search project or client..."
              className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3.5 text-[14px] text-foreground outline-none placeholder:text-secondary/70 focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="filter-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setPage(1)
              }}
              className={selectCls}
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-industry" className="sr-only">
              Filter by industry
            </label>
            <select
              id="filter-industry"
              value={industry}
              onChange={(e) => {
                setIndustry(e.target.value)
                setPage(1)
              }}
              className={selectCls}
            >
              <option value="all">All Industries</option>
              {(facets.industries || []).map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="sr-only">
              Filter by publication status
            </label>
            <select
              id="filter-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className={selectCls}
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-type" className="sr-only">
              Filter by project type
            </label>
            <select
              id="filter-type"
              value={projectType}
              onChange={(e) => {
                setProjectType(e.target.value)
                setPage(1)
              }}
              className={selectCls}
            >
              <option value="all">All Types</option>
              {typeOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="filter-sort" className="text-[12.5px] font-medium text-secondary">
              Sort by:
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value)
                setPage(1)
              }}
              className="h-[34px] rounded-[8px] border border-line-strong bg-canvas px-2.5 text-[13px] text-foreground outline-none focus:border-brand"
            >
              <option value="order">
                {canReorderProjects ? 'Display Order (Drag & Drop)' : 'Display Order'}
              </option>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-[34px] rounded-[8px] border border-line px-3 text-[12.5px] font-medium text-accent-text transition-colors hover:border-brand"
              >
                Reset Filters
              </button>
            )}

            {canReorder && (
              <span className="hidden items-center gap-1 text-[12px] text-secondary xl:inline-flex">
                <GripIcon />
                <span>{reordering ? 'Saving order...' : 'Drag rows or use ↑↓ to reorder'}</span>
              </span>
            )}
          </div>

          <p className="text-[12.5px] text-secondary tabular-nums">
            Showing <span className="font-semibold text-foreground">{rangeStart}–{rangeEnd}</span> of{' '}
            <span className="font-semibold text-foreground">{pagination.totalItems}</span>
          </p>
        </div>
      </section>

      {/* BULK ACTION BAR */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk project actions"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[11px] border border-brand/40 bg-brand/10 px-4 py-2.5"
        >
          <p className="text-[13.5px] font-semibold text-foreground">
            {selectedIds.length} project{selectedIds.length === 1 ? '' : 's'} selected
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <ProtectedAction permission={PERMISSIONS.PROJECTS_PUBLISH}>
              <button
                type="button"
                onClick={() => requestBulkAction('publish')}
                className="min-h-[34px] rounded-[8px] bg-brand px-3 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2]"
              >
                Bulk Publish
              </button>
            </ProtectedAction>
            <ProtectedAction permission={PERMISSIONS.PROJECTS_ARCHIVE}>
              <button
                type="button"
                onClick={() => requestBulkAction('archive')}
                className="min-h-[34px] rounded-[8px] border border-rose-400/50 bg-canvas px-3 text-[12.5px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
              >
                Bulk Archive
              </button>
            </ProtectedAction>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="min-h-[34px] px-2 text-[12.5px] font-medium text-secondary hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* ERROR STATE */}
      {fetchError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-300 [html[data-theme='light']_&]:text-rose-800"
        >
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={loadProjects}
            className="rounded-[8px] border border-rose-400/40 px-3 py-1 text-[12.5px] font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4. PROJECT LISTING */}
      {loading ? (
        <LoadingSkeleton viewMode={viewMode} />
      ) : projects.length === 0 ? (
        <div className="rounded-[12px] border border-line bg-surface px-5 py-12 text-center">
          <p className="font-display text-[17px] font-bold text-foreground">
            {hasActiveFilters ? 'No projects match your current filters.' : 'No projects found yet.'}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-secondary">
            {hasActiveFilters
              ? 'Adjust your search keyword or reset filters to view all portfolio records.'
              : 'Add your first client project or internal product to start building your portfolio.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="min-h-[40px] rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy"
              >
                + Add Project
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* DESKTOP TABLE VIEW (ZERO HORIZONTAL SCROLLBAR) */}
          {viewMode === 'table' && (
            <div className="hidden overflow-hidden rounded-[12px] border border-line bg-surface lg:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-canvas/55 text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
                    <th scope="col" className="w-14 py-3 pl-3 pr-1">
                      <div className="flex items-center">
                        <span className="sr-only">Order</span>
                        <input
                          type="checkbox"
                          aria-label="Select all visible projects"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAll}
                          className="ml-5 h-4 w-4 accent-[#22D3EE]"
                        />
                      </div>
                    </th>
                    <th scope="col" className="px-2 py-3">
                      Project
                    </th>
                    <th scope="col" className="hidden px-2 py-3 xl:table-cell">
                      Client &amp; Type
                    </th>
                    <th scope="col" className="w-24 px-2 py-3">
                      Status
                    </th>
                    <th scope="col" className="w-40 px-2 py-3">
                      Visibility
                    </th>
                    <th scope="col" className="hidden w-24 px-2 py-3 xl:table-cell">
                      Updated
                    </th>
                    <th scope="col" className="w-14 py-3 pl-1 pr-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {projects.map((proj) => {
                    const isSelected = selectedIds.includes(proj.id)
                    const isBusy = actionBusyId === proj.id
                    const isDragOver = dragOverId === proj.id
                    const isDragging = draggedId === proj.id

                    return (
                      <tr
                        key={proj.id}
                        draggable={canReorder && !reordering}
                        onDragStart={(e) => handleDragStart(e, proj.id)}
                        onDragOver={(e) => handleDragOver(e, proj.id)}
                        onDrop={(e) => handleDrop(e, proj.id)}
                        onDragEnd={handleDragEnd}
                        className={`transition-colors ${
                          isDragOver
                            ? 'bg-brand/15 outline outline-2 -outline-offset-2 outline-brand'
                            : isSelected
                              ? 'bg-brand/8'
                              : 'hover:bg-canvas/40'
                        } ${isDragging ? 'opacity-50' : ''}`}
                      >
                        <td className="py-3 pl-3 pr-1 align-middle">
                          <div className="flex items-center gap-1.5">
                            {canReorder ? (
                              <span
                                title="Drag to reorder"
                                className="cursor-grab text-secondary hover:text-foreground active:cursor-grabbing"
                              >
                                <GripIcon />
                              </span>
                            ) : (
                              <span className="inline-block w-4" aria-hidden="true" />
                            )}
                            <input
                              type="checkbox"
                              aria-label={`Select ${proj.title}`}
                              checked={isSelected}
                              onChange={() => toggleSelectOne(proj.id)}
                              className="h-4 w-4 accent-[#22D3EE]"
                            />
                          </div>
                        </td>

                        <td className="px-2 py-3 align-middle">
                          <div className="flex items-center gap-2.5">
                            <div className="h-9 w-12 shrink-0 overflow-hidden rounded-[6px] border border-line bg-navy">
                              {proj.desktopImage || proj.coverImage ? (
                                <img
                                  src={proj.desktopImage || proj.coverImage}
                                  alt={proj.title}
                                  loading="lazy"
                                  className="h-full w-full object-cover object-top"
                                />
                              ) : (
                                <div className="grid h-full place-content-center text-[10px] text-secondary">
                                  —
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setPreviewProject(proj)}
                                className="block max-w-[140px] truncate text-left font-display text-[13.5px] font-bold text-foreground transition-colors hover:text-accent-text xl:max-w-[190px] 2xl:max-w-[240px]"
                              >
                                {proj.title}
                              </button>
                              <span className="block max-w-[175px] truncate text-[11.5px] text-secondary xl:hidden">
                                {proj.clientName || '—'} · {proj.category}
                              </span>
                              <span className="hidden max-w-[190px] truncate text-[11.5px] text-secondary xl:block 2xl:max-w-[240px]">
                                /work/{proj.slug}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="hidden px-2 py-3 align-middle xl:table-cell">
                          <div className="min-w-0">
                            <p className="max-w-[125px] truncate text-[13px] font-medium text-foreground xl:max-w-[170px]">
                              {proj.clientName || '—'}
                            </p>
                            <p className="max-w-[125px] truncate text-[11.5px] text-secondary xl:max-w-[170px]">
                              {proj.category} · {proj.projectType}
                            </p>
                          </div>
                        </td>

                        <td className="px-2 py-3 align-middle whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isBusy}
                            title={
                              proj.status === 'published'
                                ? 'Click to move to Draft'
                                : 'Click to Publish'
                            }
                            onClick={() => handleTogglePublish(proj)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide transition-opacity hover:opacity-85 disabled:opacity-45 ${projectStatusBadge(
                              proj.status,
                            )}`}
                          >
                            <span>{proj.status}</span>
                          </button>
                        </td>

                        <td className="px-2 py-3 align-middle whitespace-nowrap">
                          {canFeature ? (
                            <div className="inline-flex flex-nowrap items-center gap-1.5">
                              <PlacementSwitch
                                checked={Boolean(proj.featured)}
                                disabled={isBusy || proj.status === 'archived'}
                                label="Home"
                                onToggle={() => handleToggleHomepage(proj)}
                              />
                              <PlacementSwitch
                                checked={Boolean(proj.showInHeroSlider)}
                                disabled={isBusy || proj.status === 'archived'}
                                label="Hero"
                                onToggle={() => handleToggleHeroSlider(proj)}
                              />
                            </div>
                          ) : (
                            <div className="inline-flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                              {proj.featured && (
                                <span className="rounded-full border border-brand/35 bg-brand/10 px-2 py-0.5 text-accent-text">
                                  Homepage
                                </span>
                              )}
                              {proj.showInHeroSlider && (
                                <span className="rounded-full border border-indigo-400/35 bg-indigo-500/10 px-2 py-0.5 text-indigo-300 [html[data-theme='light']_&]:text-indigo-800">
                                  Hero
                                </span>
                              )}
                              {!proj.featured && !proj.showInHeroSlider && (
                                <span className="text-secondary">Portfolio</span>
                              )}
                            </div>
                          )}
                        </td>

                        <td
                          title={formatAdminDate(proj.updatedAt)}
                          className="hidden px-2 py-3 align-middle text-[12px] text-secondary whitespace-nowrap xl:table-cell"
                        >
                          {formatShortDate(proj.updatedAt)}
                        </td>

                        <td className="py-3 pl-1 pr-3 text-right align-middle">
                          <ProjectActionMenu
                            project={proj}
                            busy={isBusy}
                            onEdit={() => openEditModal(proj)}
                            onPreview={() => setPreviewProject(proj)}
                            onDuplicate={() => handleDuplicate(proj)}
                            onTogglePublish={() => handleTogglePublish(proj)}
                            onToggleHomepage={canFeature ? () => handleToggleHomepage(proj) : undefined}
                            onToggleHeroSlider={canFeature ? () => handleToggleHeroSlider(proj) : undefined}
                            onArchive={canArchive ? () => requestArchiveOrRestore(proj) : undefined}
                            onDelete={canDelete ? () => requestDeleteProject(proj) : undefined}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* GRID VIEW + COMPACT MOBILE CARDS */}
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3'
                : 'space-y-3 lg:hidden'
            }
          >
            {projects.map((proj, index) => {
              const isSelected = selectedIds.includes(proj.id)
              const isBusy = actionBusyId === proj.id
              const isDragOver = dragOverId === proj.id
              const isDragging = draggedId === proj.id
              const thumb = proj.desktopImage || proj.coverImage

              return (
                <article
                  key={proj.id}
                  draggable={canReorder && !reordering}
                  onDragStart={(e) => handleDragStart(e, proj.id)}
                  onDragOver={(e) => handleDragOver(e, proj.id)}
                  onDrop={(e) => handleDrop(e, proj.id)}
                  onDragEnd={handleDragEnd}
                  className={`rounded-[12px] border bg-surface transition-all ${
                    isDragOver
                      ? 'border-brand ring-2 ring-brand/40'
                      : isSelected
                        ? 'border-brand'
                        : 'border-line'
                  } ${isDragging ? 'opacity-50' : ''}`}
                >
                  {viewMode === 'grid' && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[11px] bg-navy">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={proj.title}
                          loading="lazy"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="grid h-full place-content-center text-xs text-secondary">
                          No desktop screenshot
                        </div>
                      )}
                      <label className="absolute left-2.5 top-2.5 grid h-7 w-7 cursor-pointer place-content-center rounded-[7px] bg-[#09090B]/80 backdrop-blur-sm">
                        <input
                          type="checkbox"
                          aria-label={`Select ${proj.title}`}
                          checked={isSelected}
                          onChange={() => toggleSelectOne(proj.id)}
                          className="h-4 w-4 accent-[#22D3EE]"
                        />
                      </label>
                      {canReorder && (
                        <span
                          title="Drag to reorder"
                          className="absolute right-2.5 top-2.5 grid h-7 w-7 cursor-grab place-content-center rounded-[7px] bg-[#09090B]/80 text-white backdrop-blur-sm"
                        >
                          <GripIcon />
                        </span>
                      )}
                    </div>
                  )}

                  <div className="space-y-3 p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        {viewMode !== 'grid' && (
                          <input
                            type="checkbox"
                            aria-label={`Select ${proj.title}`}
                            checked={isSelected}
                            onChange={() => toggleSelectOne(proj.id)}
                            className="mt-1 h-4 w-4 shrink-0 accent-[#22D3EE]"
                          />
                        )}
                        {viewMode !== 'grid' && (
                          <div className="h-11 w-14 shrink-0 overflow-hidden rounded-[7px] border border-line bg-navy">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={proj.title}
                                loading="lazy"
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="grid h-full place-content-center text-[10px] text-secondary">
                                —
                              </div>
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => setPreviewProject(proj)}
                            className="block text-left font-display text-[15px] font-bold leading-snug text-foreground hover:text-accent-text"
                          >
                            {proj.title}
                          </button>
                          <p className="mt-0.5 text-[12.5px] leading-snug text-secondary">
                            {proj.clientName || '—'} · {proj.category}
                          </p>
                        </div>
                      </div>

                      <ProjectActionMenu
                        project={proj}
                        busy={isBusy}
                        onEdit={() => openEditModal(proj)}
                        onPreview={() => setPreviewProject(proj)}
                        onDuplicate={() => handleDuplicate(proj)}
                        onTogglePublish={() => handleTogglePublish(proj)}
                        onToggleHomepage={canFeature ? () => handleToggleHomepage(proj) : undefined}
                        onToggleHeroSlider={canFeature ? () => handleToggleHeroSlider(proj) : undefined}
                        onArchive={canArchive ? () => requestArchiveOrRestore(proj) : undefined}
                        onDelete={canDelete ? () => requestDeleteProject(proj) : undefined}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePublish(proj)}
                        className={`rounded-md border px-2 py-0.5 uppercase tracking-wide ${projectStatusBadge(
                          proj.status,
                        )}`}
                      >
                        {proj.status}
                      </button>
                      <span className="rounded-md border border-line bg-canvas px-2 py-0.5 font-medium text-secondary">
                        {proj.projectType}
                      </span>
                    </div>

                    {(canFeature || canReorder || proj.featured || proj.showInHeroSlider) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                        {canFeature ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PlacementSwitch
                              checked={Boolean(proj.featured)}
                              disabled={isBusy || proj.status === 'archived'}
                              label="Homepage"
                              onToggle={() => handleToggleHomepage(proj)}
                            />
                            <PlacementSwitch
                              checked={Boolean(proj.showInHeroSlider)}
                              disabled={isBusy || proj.status === 'archived'}
                              label="Hero Slider"
                              onToggle={() => handleToggleHeroSlider(proj)}
                            />
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                            {proj.featured && (
                              <span className="rounded-full border border-brand/35 bg-brand/10 px-2 py-0.5 text-accent-text">
                                Featured on Homepage
                              </span>
                            )}
                            {proj.showInHeroSlider && (
                              <span className="rounded-full border border-indigo-400/35 bg-indigo-500/10 px-2 py-0.5 text-indigo-300 [html[data-theme='light']_&]:text-indigo-800">
                                In Hero Slider
                              </span>
                            )}
                          </div>
                        )}

                        {canReorder && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={index === 0 || reordering}
                              aria-label={`Move ${proj.title} up`}
                              onClick={() => moveProjectByIndex(index, index - 1)}
                              className="grid h-7 w-7 place-content-center rounded-[6px] border border-line bg-canvas text-[11px] text-secondary hover:text-foreground disabled:opacity-30"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={index === projects.length - 1 || reordering}
                              aria-label={`Move ${proj.title} down`}
                              onClick={() => moveProjectByIndex(index, index + 1)}
                              className="grid h-7 w-7 place-content-center rounded-[6px] border border-line bg-canvas text-[11px] text-secondary hover:text-foreground disabled:opacity-30"
                            >
                              ↓
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <p className="text-[11.5px] text-secondary">
                      Updated {formatAdminDate(proj.updatedAt)}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>

          {/* PAGINATION BAR */}
          <nav
            aria-label="Projects pagination"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-line bg-surface px-4 py-3 text-[13px]"
          >
            <div className="flex items-center gap-2 text-secondary">
              <span>Rows:</span>
              <select
                aria-label="Projects per page"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value))
                  setPage(1)
                }}
                className="h-8 rounded-[7px] border border-line-strong bg-canvas px-2 text-[12.5px] text-foreground outline-none"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[34px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-1.5 text-[12.5px] tabular-nums text-secondary">
                Page <strong className="text-foreground">{pagination.page}</strong> of{' '}
                <strong className="text-foreground">{pagination.totalPages}</strong>
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="min-h-[34px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </nav>
        </>
      )}

      {/* ACCESSIBLE MODALS & CONFIRMATION DIALOG */}
      <ProjectFormModal
        key={editingId || (formOpen ? 'new' : 'closed')}
        open={formOpen}
        editing={Boolean(editingId)}
        form={form}
        setForm={setForm}
        busy={formBusy}
        uploadingField={uploadingField}
        onUploadImage={handleUploadImage}
        onUploadGallery={handleUploadGallery}
        onSubmit={handleFormSubmit}
        onClose={closeFormModal}
        canArchive={canArchive}
        canFeature={canFeature}
        canReorder={canReorderProjects}
      />

      <ProjectPreviewModal
        project={previewProject}
        onClose={() => setPreviewProject(null)}
        onEdit={(proj) => openEditModal(proj)}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        busy={bulkBusy}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
