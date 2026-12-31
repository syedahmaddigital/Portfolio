import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  createAdminBlog,
  createAdminProject,
  createAdminTeamMember,
  deleteAdminBlog,
  deleteAdminInquiry,
  deleteAdminProject,
  deleteAdminTeamMember,
  fetchAdminOverview,
  fetchAdminProfile,
  loginAdmin,
  updateAdminBlog,
  updateAdminInquiryStatus, 
  updateAdminPassword,
  updateAdminProject,
  updateAdminTeamMember,
  uploadAdminImage,
} from '../api.js'
import SEO from '../components/ui/SEO.jsx'
import { brand } from '../data.js'

const TOKEN_KEY = 'sa-admin-token'

const PROJECT_CATEGORIES = [
  'Websites',
  'Full Stack Applications',
  'E-Commerce',
  'Custom Software',
  'AI & Automation',
  'UI/UX Design',
  'Graphic Design',
  'SEO & Social',
  'Branding',
]

const PROJECT_TYPES = ['Client Work', 'Internal Product', 'Concept']

const BLOG_CATEGORIES = [
  'Web Development',
  'AI & Automation',
  'Business Software',
  'E-Commerce',
  'SEO',
  'Digital Marketing',
  'UI/UX Design',
  'Business Growth',
]

const EMPTY_PROJECT_FORM = {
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

const EMPTY_TEAM_FORM = {
  fullName: '',
  designation: '',
  bio: '',
  expertise: '',
  photo: '',
  linkedin: '',
  github: '',
  published: true,
}

const EMPTY_BLOG_FORM = {
  title: '',
  category: 'Web Development',
  excerpt: '',
  content: '',
  coverImage: '',
  readingTime: '5 min read',
  status: 'draft',
}

function NavIcon({ id, className = 'h-[18px] w-[18px]' }) {
  switch (id) {
    case 'overview':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      )
    case 'inquiries':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" />
          <path d="m22 8-10 6L2 8" />
        </svg>
      )
    case 'projects':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        </svg>
      )
    case 'team':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'blogs':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8M8 11h6" />
        </svg>
      )
    case 'media':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8.5" cy="9.5" r="1.5" />
          <path d="m21 15-5-5L5 20" />
        </svg>
      )
    case 'settings':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      )
    default:
      return null
  }
}

function MonthlyInquiriesGraph({ data = [] }) {
  const series = data.length
    ? data
    : [
        { key: 'm1', label: 'Jul', count: 0 },
        { key: 'm2', label: 'Aug', count: 0 },
        { key: 'm3', label: 'Sep', count: 0 },
        { key: 'm4', label: 'Oct', count: 0 },
        { key: 'm5', label: 'Nov', count: 0 },
        { key: 'm6', label: 'Dec', count: 0 },
      ]

  const total6m = series.reduce((sum, item) => sum + (item.count || 0), 0)
  const maxVal = Math.max(4, ...series.map((item) => item.count || 0))
  const chartW = 540
  const chartH = 190
  const padTop = 22
  const padBottom = 30
  const padX = 28
  const plotH = chartH - padTop - padBottom
  const slotW = (chartW - padX * 2) / series.length
  const barW = Math.min(38, slotW * 0.48)

  const linePoints = series
    .map((item, idx) => {
      const cx = padX + idx * slotW + slotW / 2
      const ratio = (item.count || 0) / maxVal
      const cy = padTop + plotH - ratio * plotH
      return `${cx},${cy}`
    })
    .join(' ')

  return (
    <div className="rounded-[14px] border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-[17px] font-bold text-foreground">
            Monthly Inquiries Graph
          </h2>
          <p className="mt-0.5 text-[13px] text-secondary">
            Last 6 months of client inquiries recorded in MongoDB Atlas
          </p>
        </div>
        <span className="rounded-md border border-line bg-canvas px-2.5 py-1 text-[12px] font-semibold tabular-nums text-accent-text">
          {total6m} total (6 mo)
        </span>
      </div>

      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          role="img"
          aria-label="Monthly client inquiries graph for the last 6 months"
          className="h-[195px] w-full min-w-[320px]"
        >
          {/* Horizontal guide lines */}
          {[0, 0.5, 1].map((ratio) => {
            const y = padTop + plotH - ratio * plotH
            const val = Math.round(maxVal * ratio)
            return (
              <g key={ratio}>
                <line
                  x1={padX}
                  x2={chartW - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeDasharray="3 4"
                />
                <text
                  x={padX - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="currentColor"
                  opacity="0.5"
                >
                  {val}
                </text>
              </g>
            )
          })}

          {/* Trend polyline */}
          <polyline
            fill="none"
            stroke="#22D3EE"
            strokeWidth="2"
            strokeOpacity="0.6"
            points={linePoints}
          />

          {/* Bars + value pills + month labels */}
          {series.map((item, idx) => {
            const cx = padX + idx * slotW + slotW / 2
            const count = item.count || 0
            const barH = count > 0 ? Math.max(8, (count / maxVal) * plotH) : 4
            const y = padTop + plotH - barH

            return (
              <g key={item.key}>
                <rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill={count > 0 ? '#22D3EE' : 'currentColor'}
                  fillOpacity={count > 0 ? '0.88' : '0.14'}
                />
                <circle
                  cx={cx}
                  cy={padTop + plotH - (count / maxVal) * plotH}
                  r="3.5"
                  fill="#22D3EE"
                />
                <text
                  x={cx}
                  y={y - 7}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="currentColor"
                  opacity={count > 0 ? '0.95' : '0.5'}
                >
                  {count}
                </text>
                <text
                  x={cx}
                  y={chartH - 8}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="500"
                  fill="currentColor"
                  opacity="0.68"
                >
                  {item.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

function formatDate(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}

function activityDotClass(category) {
  switch (category) {
    case 'project':
      return 'bg-[#22D3EE]'
    case 'team':
      return 'bg-indigo-400'
    case 'blog':
      return 'bg-amber-400'
    case 'inquiry':
      return 'bg-emerald-400'
    case 'media':
      return 'bg-sky-400'
    default:
      return 'bg-secondary'
  }
}

function statusBadgeClass(status) {
  switch (status) {
    case 'converted':
      return 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    case 'replied':
      return 'border-sky-400/35 bg-sky-500/10 text-sky-300 [html[data-theme="light"]_&]:text-sky-800'
    case 'archived':
      return 'border-line bg-canvas text-secondary'
    default:
      return 'border-brand/40 bg-brand/10 text-accent-text'
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.readAsDataURL(file)
  })
}

const inputCls =
  'h-[44px] w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-secondary/70 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)]'

export default function AdminDashboardPage({ theme = 'dark', toggleTheme }) {
  const [token, setToken] = useState(() => {
    if (typeof window === 'undefined') return ''
    return window.sessionStorage.getItem(TOKEN_KEY) || ''
  })
  const [admin, setAdmin] = useState(null)
  const [overview, setOverview] = useState(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [banner, setBanner] = useState({ type: '', text: '' })

  // Direct login gate state
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [loginError, setLoginError] = useState('')

  // Inquiries state
  const [inquiryFilter, setInquiryFilter] = useState('all')
  const [inquirySearch, setInquirySearch] = useState('')
  const [selectedInquiryId, setSelectedInquiryId] = useState('')

  // Projects CRUD state
  const [projectEditorOpen, setProjectEditorOpen] = useState(false)
  const [editingProjectId, setEditingProjectId] = useState('')
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT_FORM)
  const [projectBusy, setProjectBusy] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)

  // Team CRUD state
  const [teamEditorOpen, setTeamEditorOpen] = useState(false)
  const [editingTeamId, setEditingTeamId] = useState('')
  const [teamForm, setTeamForm] = useState(EMPTY_TEAM_FORM)
  const [teamBusy, setTeamBusy] = useState(false)
  const [uploadingTeamPhoto, setUploadingTeamPhoto] = useState(false)

  // Blogs CRUD state
  const [blogEditorOpen, setBlogEditorOpen] = useState(false)
  const [editingBlogId, setEditingBlogId] = useState('')
  const [blogForm, setBlogForm] = useState(EMPTY_BLOG_FORM)
  const [blogBusy, setBlogBusy] = useState(false)
  const [uploadingBlogCover, setUploadingBlogCover] = useState(false)

  // Cloudinary Media Library state
  const [uploadedAssets, setUploadedAssets] = useState([])
  const [mediaUploading, setMediaUploading] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState('')

  // Settings Password state
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [pwdBusy, setPwdBusy] = useState(false)

  const clearSession = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(TOKEN_KEY)
    }
    setToken('')
    setAdmin(null)
    setOverview(null)
  }, [])

  const notify = (type, text) => setBanner({ type, text })

  const refreshData = useCallback(
    async (activeToken) => {
      if (!activeToken) return
      setLoading(true)
      try {
        const [profileRes, overviewRes] = await Promise.all([
          fetchAdminProfile(activeToken),
          fetchAdminOverview(activeToken),
        ])
        setAdmin(profileRes.admin)
        setOverview(overviewRes)
      } catch (err) {
        if (
          err.message?.toLowerCase().includes('session') ||
          err.message?.toLowerCase().includes('authentication')
        ) {
          clearSession()
        } else {
          notify('error', err.message || 'Could not load dashboard data.')
        }
      } finally {
        setLoading(false)
      }
    },
    [clearSession],
  )

  useEffect(() => {
    if (!token) return undefined
    let alive = true
    Promise.all([fetchAdminProfile(token), fetchAdminOverview(token)])
      .then(([profileRes, overviewRes]) => {
        if (!alive) return
        setAdmin(profileRes.admin)
        setOverview(overviewRes)
      })
      .catch((err) => {
        if (!alive) return
        if (
          err.message?.toLowerCase().includes('session') ||
          err.message?.toLowerCase().includes('authentication')
        ) {
          clearSession()
        } else {
          setBanner({ type: 'error', text: err.message || 'Could not load dashboard data.' })
        }
      })
    return () => {
      alive = false
    }
  }, [token, clearSession])

  useEffect(() => {
    if (!sidebarOpen) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebarOpen])

  const handleLoginSubmit = async (e) => {
    e.preventDefault()
    if (loginBusy) return
    setLoginError('')
    const cleanEmail = loginEmail.trim().toLowerCase()
    if (!cleanEmail || !loginPassword) {
      setLoginError('Please enter your admin email and password.')
      return
    }
    setLoginBusy(true)
    try {
      const data = await loginAdmin({ email: cleanEmail, password: loginPassword })
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(TOKEN_KEY, data.token)
      }
      setToken(data.token)
      setAdmin(data.admin)
      setLoginPassword('')
    } catch (err) {
      setLoginError(err.message || 'Invalid email or password.')
    } finally {
      setLoginBusy(false)
    }
  }

  /* ---- Inquiries Actions ---- */
  const filteredInquiries = useMemo(() => {
    const list = overview?.messages || []
    const q = inquirySearch.trim().toLowerCase()
    return list.filter((item) => {
      if (inquiryFilter !== 'all' && item.status !== inquiryFilter) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q)
      )
    })
  }, [overview, inquiryFilter, inquirySearch])

  const selectedInquiry =
    filteredInquiries.find((m) => m.id === selectedInquiryId) || filteredInquiries[0] || null

  const handleInquiryStatus = async (id, status) => {
    if (!token) return
    try {
      await updateAdminInquiryStatus(token, id, status)
      await refreshData(token)
      notify('ok', status === 'converted' ? 'Marked as Converted Client.' : `Inquiry marked as ${status}.`)
    } catch (err) {
      notify('error', err.message || 'Could not update inquiry status.')
    }
  }

  const handleInquiryDelete = async (id) => {
    if (!token) return
    try {
      await deleteAdminInquiry(token, id)
      if (selectedInquiryId === id) setSelectedInquiryId('')
      await refreshData(token)
      notify('ok', 'Inquiry deleted from MongoDB.')
    } catch (err) {
      notify('error', err.message || 'Could not delete inquiry.')
    }
  }

  /* ---- Projects Actions ---- */
  const openCreateProject = () => {
    setEditingProjectId('')
    setProjectForm(EMPTY_PROJECT_FORM)
    setProjectEditorOpen(true)
    setActiveTab('projects')
    setSidebarOpen(false)
  }

  const openEditProject = (proj) => {
    setEditingProjectId(proj.id)
    setProjectForm({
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
    setProjectEditorOpen(true)
  }

  const handleProjectCoverUpload = async (e) => {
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
      setProjectForm((prev) => ({ ...prev, coverImage: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', 'Cover image uploaded to Cloudinary.')
    } catch (err) {
      notify('error', err.message || 'Cloudinary upload failed.')
    } finally {
      setUploadingCover(false)
    }
  }

  const handleSaveProject = async (e) => {
    e.preventDefault()
    if (!token || projectBusy) return
    if (!projectForm.title.trim()) {
      notify('error', 'Project title is required.')
      return
    }
    setProjectBusy(true)
    try {
      if (editingProjectId) {
        const res = await updateAdminProject(token, editingProjectId, projectForm)
        notify('ok', `Updated "${res.project.title}".`)
      } else {
        const res = await createAdminProject(token, projectForm)
        notify('ok', `Added "${res.project.title}" to MongoDB Atlas.`)
      }
      setProjectEditorOpen(false)
      setEditingProjectId('')
      setProjectForm(EMPTY_PROJECT_FORM)
      await refreshData(token)
    } catch (err) {
      notify('error', err.message || 'Could not save project.')
    } finally {
      setProjectBusy(false)
    }
  }

  const handleDeleteProject = async (proj) => {
    if (!token) return
    try {
      await deleteAdminProject(token, proj.id)
      await refreshData(token)
      notify('ok', `Deleted "${proj.title}".`)
    } catch (err) {
      notify('error', err.message || 'Could not delete project.')
    }
  }

  /* ---- Team Member Actions ---- */
  const openCreateTeam = () => {
    setEditingTeamId('')
    setTeamForm(EMPTY_TEAM_FORM)
    setTeamEditorOpen(true)
    setActiveTab('team')
    setSidebarOpen(false)
  }

  const openEditTeam = (member) => {
    setEditingTeamId(member.id)
    setTeamForm({
      fullName: member.fullName || '',
      designation: member.designation || '',
      bio: member.bio || '',
      expertise: (member.expertise || []).join(', '),
      photo: member.photo || '',
      linkedin: member.linkedin || '',
      github: member.github || '',
      published: member.published !== false,
    })
    setTeamEditorOpen(true)
  }

  const handleTeamPhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 5 MB.')
      return
    }
    setUploadingTeamPhoto(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const res = await uploadAdminImage(token, { file: dataUrl, folder: 'syed-ahmad-digital/team' })
      setTeamForm((prev) => ({ ...prev, photo: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', 'Portrait uploaded to Cloudinary.')
    } catch (err) {
      notify('error', err.message || 'Cloudinary upload failed.')
    } finally {
      setUploadingTeamPhoto(false)
    }
  }

  const handleSaveTeam = async (e) => {
    e.preventDefault()
    if (!token || teamBusy) return
    if (!teamForm.fullName.trim() || !teamForm.designation.trim()) {
      notify('error', 'Full name and designation are required.')
      return
    }
    setTeamBusy(true)
    try {
      if (editingTeamId) {
        const res = await updateAdminTeamMember(token, editingTeamId, teamForm)
        notify('ok', `Updated "${res.teamMember.fullName}".`)
      } else {
        const res = await createAdminTeamMember(token, teamForm)
        notify('ok', `Added "${res.teamMember.fullName}" to team.`)
      }
      setTeamEditorOpen(false)
      setEditingTeamId('')
      setTeamForm(EMPTY_TEAM_FORM)
      await refreshData(token)
    } catch (err) {
      notify('error', err.message || 'Could not save team member.')
    } finally {
      setTeamBusy(false)
    }
  }

  const handleDeleteTeam = async (member) => {
    if (!token) return
    try {
      await deleteAdminTeamMember(token, member.id)
      await refreshData(token)
      notify('ok', `Removed "${member.fullName}".`)
    } catch (err) {
      notify('error', err.message || 'Could not delete team member.')
    }
  }

  /* ---- Blog Actions ---- */
  const openWriteBlog = () => {
    setEditingBlogId('')
    setBlogForm(EMPTY_BLOG_FORM)
    setBlogEditorOpen(true)
    setActiveTab('blogs')
    setSidebarOpen(false)
  }

  const openEditBlog = (post) => {
    setEditingBlogId(post.id)
    setBlogForm({
      title: post.title || '',
      category: post.category || 'Web Development',
      excerpt: post.excerpt || '',
      content: post.content || '',
      coverImage: post.coverImage || '',
      readingTime: post.readingTime || '5 min read',
      status: post.status || 'draft',
    })
    setBlogEditorOpen(true)
  }

  const handleBlogCoverUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 5 MB.')
      return
    }
    setUploadingBlogCover(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const res = await uploadAdminImage(token, { file: dataUrl, folder: 'syed-ahmad-digital/blogs' })
      setBlogForm((prev) => ({ ...prev, coverImage: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', 'Blog cover uploaded to Cloudinary.')
    } catch (err) {
      notify('error', err.message || 'Cloudinary upload failed.')
    } finally {
      setUploadingBlogCover(false)
    }
  }

  const handleSaveBlog = async (e) => {
    e.preventDefault()
    if (!token || blogBusy) return
    if (blogForm.title.trim().length < 3) {
      notify('error', 'Blog title must be at least 3 characters.')
      return
    }
    setBlogBusy(true)
    try {
      if (editingBlogId) {
        const res = await updateAdminBlog(token, editingBlogId, blogForm)
        notify('ok', `Updated blog "${res.blog.title}".`)
      } else {
        const res = await createAdminBlog(token, blogForm)
        notify(
          'ok',
          res.blog.status === 'published'
            ? `Published "${res.blog.title}".`
            : `Saved draft "${res.blog.title}".`,
        )
      }
      setBlogEditorOpen(false)
      setEditingBlogId('')
      setBlogForm(EMPTY_BLOG_FORM)
      await refreshData(token)
    } catch (err) {
      notify('error', err.message || 'Could not save blog post.')
    } finally {
      setBlogBusy(false)
    }
  }

  const handleToggleBlogStatus = async (post) => {
    if (!token) return
    const nextStatus = post.status === 'published' ? 'draft' : 'published'
    try {
      await updateAdminBlog(token, post.id, { status: nextStatus })
      await refreshData(token)
      notify('ok', nextStatus === 'published' ? `Published "${post.title}".` : `Moved "${post.title}" to drafts.`)
    } catch (err) {
      notify('error', err.message || 'Could not update blog status.')
    }
  }

  const handleDeleteBlog = async (post) => {
    if (!token) return
    try {
      await deleteAdminBlog(token, post.id)
      await refreshData(token)
      notify('ok', `Deleted "${post.title}".`)
    } catch (err) {
      notify('error', err.message || 'Could not delete blog.')
    }
  }

  /* ---- Media & Settings Actions ---- */
  const handleStandaloneMediaUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 5 MB.')
      return
    }
    setMediaUploading(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const res = await uploadAdminImage(token, { file: dataUrl })
      setUploadedAssets((prev) => [res.media, ...prev])
      await refreshData(token)
      notify('ok', 'Image uploaded to Cloudinary.')
    } catch (err) {
      notify('error', err.message || 'Cloudinary upload failed.')
    } finally {
      setMediaUploading(false)
    }
  }

  const handleCopyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedUrl(url)
      window.setTimeout(() => setCopiedUrl(''), 2000)
    } catch {
      notify('error', 'Could not copy URL automatically.')
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (!token || pwdBusy) return
    if (pwdForm.newPassword.length < 8) {
      notify('error', 'New password must be at least 8 characters long.')
      return
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      notify('error', 'New password and confirmation do not match.')
      return
    }
    setPwdBusy(true)
    try {
      await updateAdminPassword(token, {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      })
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      await refreshData(token)
      notify('ok', 'Admin password updated securely in MongoDB Atlas.')
    } catch (err) {
      notify('error', err.message || 'Could not update password.')
    } finally {
      setPwdBusy(false)
    }
  }

  const stats = overview?.stats || {}

  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'inquiries', label: 'Inquiries', badge: stats.newMessagesCount || 0 },
    { id: 'projects', label: 'Projects', badge: stats.projectsCount || 0 },
    { id: 'team', label: 'Team Members', badge: stats.teamCount || 0 },
    { id: 'blogs', label: 'Blogs', badge: stats.publishedBlogsCount || 0 },
    { id: 'media', label: 'Media (Cloudinary)' },
    { id: 'settings', label: 'Settings' },
  ]

  const activeNavMeta = navItems.find((item) => item.id === activeTab) || navItems[0]

  // Direct login gate when visiting /admin while signed out
  if (!token) {
    return (
      <>
        <SEO title="Admin Sign In" path="/admin" noIndex />
        <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-foreground">
          <div className="w-full max-w-md space-y-6 rounded-[16px] border border-line bg-surface p-6 shadow-[0_24px_64px_rgba(0,0,0,0.28)] sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <img src={brand.logo} alt="" aria-hidden="true" width="34" height="34" className="h-8 w-8 object-contain" />
                <span className="leading-tight">
                  <span className="block font-display text-[15px] font-bold text-foreground">
                    {brand.shortName}
                  </span>
                  <span className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-accent-text">
                    Admin Console
                  </span>
                </span>
              </Link>
              <Link to="/" className="text-[13px] font-medium text-secondary hover:text-foreground">
                ← Website
              </Link>
            </div>

            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-extrabold tracking-[-0.025em] text-foreground">
                Sign in to Dashboard
              </h1>
              <p className="text-[14px] text-secondary">
                Manage projects, team members, blogs, client inquiries and Cloudinary media.
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-[10px] border border-rose-400/40 bg-rose-500/10 px-3.5 py-2.5 text-[13.5px] text-rose-300 [html[data-theme='light']_&]:text-rose-700"
              >
                {loginError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="dash-login-email" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
                  Admin Email
                </label>
                <input
                  id="dash-login-email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="syedahmaddigital@gmail.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="dash-login-password" className="mb-1.5 block text-[13.5px] font-medium text-foreground">
                  Password
                </label>
                <input
                  id="dash-login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className={inputCls}
                />
              </div>

              <button
                type="submit"
                disabled={loginBusy}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 text-[14.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2] disabled:opacity-55"
              >
                <span>{loginBusy ? 'Signing In...' : 'Open Dashboard ↗'}</span>
              </button>
            </form>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <SEO title="Admin Dashboard" path="/admin" noIndex />

      <div className="flex min-h-screen bg-canvas text-foreground">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#080F1C]/75 backdrop-blur-sm lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* SIDEBAR NAVIGATION */}
        <aside
          aria-label="Admin sidebar navigation"
          className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col justify-between border-r border-line bg-[#080F1C] text-[#FFFFFF] transition-transform duration-200 ease-out lg:static lg:translate-x-0 [html[data-theme='light']_&]:bg-white [html[data-theme='light']_&]:text-ink ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div>
            {/* Brand Header */}
            <div className="flex h-[68px] items-center justify-between border-b border-line px-5">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <img src={brand.logo} alt="" aria-hidden="true" width="32" height="32" className="h-8 w-8 shrink-0 object-contain" />
                <span className="leading-tight">
                  <span className="block font-display text-[14.5px] font-bold tracking-[-0.02em]">
                    {brand.shortName}
                  </span>
                  <span className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-accent-text">
                    Admin Panel
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="grid h-9 w-9 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground lg:hidden"
              >
                ✕
              </button>
            </div>

            {/* Sidebar Links */}
            <nav className="space-y-1 p-3.5" aria-label="Dashboard sections">
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">
                Workspace
              </p>
              {navItems.map((item) => {
                const active = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setActiveTab(item.id)
                      setSidebarOpen(false)
                      setBanner({ type: '', text: '' })
                    }}
                    className={`flex min-h-[42px] w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-[14px] font-medium transition-colors ${
                      active
                        ? 'bg-brand font-semibold text-navy'
                        : 'text-secondary hover:bg-surface hover:text-foreground'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <NavIcon id={item.id} />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          active ? 'bg-navy/15 text-navy' : 'bg-surface text-accent-text'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Sidebar Bottom Actions */}
          <div className="space-y-2 border-t border-line p-3.5">
            <div className="flex items-center justify-between gap-2 rounded-[10px] border border-line bg-surface/60 px-3 py-2 text-[12.5px]">
              <span className="flex items-center gap-2 text-secondary">
                <span
                  className={`h-2 w-2 rounded-full ${
                    overview?.system?.db === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>MongoDB Atlas</span>
              </span>
              <span className="font-semibold text-foreground">
                {overview?.system?.db === 'connected' ? 'Live' : 'Syncing'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="min-h-[38px] rounded-[9px] border border-line px-2.5 text-[12.5px] font-medium text-secondary transition-colors hover:border-line-strong hover:text-foreground"
              >
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </button>
              <Link
                to="/"
                className="inline-flex min-h-[38px] items-center justify-center rounded-[9px] border border-line px-2.5 text-[12.5px] font-medium text-secondary transition-colors hover:border-line-strong hover:text-foreground"
              >
                View Website ↗
              </Link>
            </div>

            <button
              type="button"
              onClick={clearSession}
              className="min-h-[40px] w-full rounded-[9px] border border-line text-[13px] font-semibold text-rose-400 transition-colors hover:border-rose-400/50 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
            >
              Sign Out
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header Bar */}
          <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b border-line bg-canvas/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar navigation"
                className="grid h-10 w-10 shrink-0 place-content-center rounded-[9px] border border-line text-foreground hover:bg-surface lg:hidden"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </button>

              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                  Admin / {activeNavMeta.label}
                </p>
                <h1 className="truncate font-display text-[19px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[21px]">
                  {activeNavMeta.label}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => refreshData(token)}
                disabled={loading}
                className="min-h-[38px] rounded-[9px] border border-line-strong px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-surface disabled:opacity-50"
              >
                {loading ? 'Syncing...' : 'Refresh'}
              </button>

              <div className="hidden items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3 py-1.5 sm:flex">
                <span className="grid h-7 w-7 place-content-center rounded-md bg-brand text-[11px] font-extrabold text-navy">
                  SA
                </span>
                <span className="text-[12.5px] leading-tight">
                  <span className="block font-semibold text-foreground">{admin?.name || 'Admin'}</span>
                  <span className="block text-[11px] text-secondary">{admin?.email || 'syedahmaddigital@gmail.com'}</span>
                </span>
              </div>
            </div>
          </header>

          {/* Workspace Body */}
          <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
            {banner.text && (
              <div
                role={banner.type === 'error' ? 'alert' : 'status'}
                className={`flex items-center justify-between gap-4 rounded-[12px] border px-4 py-3 text-[13.5px] ${
                  banner.type === 'error'
                    ? 'border-rose-400/40 bg-rose-500/10 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
                    : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                }`}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner({ type: '', text: '' })}
                  className="text-xs font-semibold opacity-75 hover:opacity-100"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* ==================== TAB 1: OVERVIEW ==================== */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Quick Actions Strip */}
                <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={openCreateProject}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
                  >
                    <span>+ Add Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCreateTeam}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-4 text-[13.5px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
                  >
                    <span>+ Add Team Member</span>
                  </button>
                  <button
                    type="button"
                    onClick={openWriteBlog}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-4 text-[13.5px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text"
                  >
                    <span>+ Write Blog</span>
                  </button>
                  <Link
                    to="/"
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] border border-line bg-transparent px-4 text-[13.5px] font-medium text-secondary transition-colors hover:border-line-strong hover:bg-surface hover:text-foreground"
                  >
                    <span>View Website</span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                </section>

                {/* 6 Core Agency KPI Cards */}
                <section aria-label="Key metrics" className="grid grid-cols-2 gap-3.5 sm:gap-4 md:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('projects')}
                    className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
                  >
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                      Total Projects
                    </p>
                    <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
                      {stats.projectsCount ?? 0}
                    </p>
                    <p className="mt-1 text-[12.5px] text-secondary">
                      {stats.featuredCount ?? 0} featured on site
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('team')}
                    className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
                  >
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                      Total Team Members
                    </p>
                    <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
                      {stats.teamCount ?? 0}
                    </p>
                    <p className="mt-1 text-[12.5px] text-secondary">Verified studio profiles</p>
                  </button>

                  <Link
                    to="/services"
                    className="block rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
                  >
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                      Total Services
                    </p>
                    <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
                      {stats.servicesCount ?? 87}
                    </p>
                    <p className="mt-1 text-[12.5px] text-secondary">Across 9 categories</p>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setInquiryFilter('new')
                      setActiveTab('inquiries')
                    }}
                    className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
                  >
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-accent-text">
                      New Client Inquiries
                    </p>
                    <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
                      {stats.newMessagesCount ?? 0}
                    </p>
                    <p className="mt-1 text-[12.5px] text-secondary">
                      {stats.messagesCount ?? 0} total messages
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInquiryFilter('converted')
                      setActiveTab('inquiries')
                    }}
                    className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
                  >
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
                      Converted Clients
                    </p>
                    <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
                      {stats.convertedClientsCount ?? 0}
                    </p>
                    <p className="mt-1 text-[12.5px] text-secondary">Won from inquiries</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('blogs')}
                    className="rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand/60 sm:p-5"
                  >
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                      Published Blogs
                    </p>
                    <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
                      {stats.publishedBlogsCount ?? 0}
                    </p>
                    <p className="mt-1 text-[12.5px] text-secondary">
                      {stats.blogsCount ?? 0} total articles
                    </p>
                  </button>
                </section>

                {/* Monthly Inquiries Graph */}
                <MonthlyInquiriesGraph data={overview?.monthlyInquiries} />

                {/* Bottom Grid: Recent Client Messages + Recent Activities */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Recent Client Messages */}
                  <section className="space-y-4 rounded-[14px] border border-line bg-surface p-5 lg:col-span-7">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-[17px] font-bold text-foreground">
                          Recent Client Messages
                        </h2>
                        <p className="text-[12.5px] text-secondary">Latest leads submitted via website forms</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setInquiryFilter('all')
                          setActiveTab('inquiries')
                        }}
                        className="text-[13px] font-semibold text-accent-text hover:underline"
                      >
                        View all →
                      </button>
                    </div>

                    {!overview?.messages?.length ? (
                      <p className="rounded-[10px] border border-dashed border-line py-8 text-center text-[14px] text-secondary">
                        No client messages yet. New contact form inquiries will appear here in real time.
                      </p>
                    ) : (
                      <ul className="divide-y divide-line border-t border-line">
                        {overview.messages.slice(0, 5).map((item) => (
                          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-foreground">{item.name}</p>
                              <p className="truncate text-[12.5px] text-secondary">
                                {item.service || 'General Inquiry'} · {item.email}
                              </p>
                              <p className="mt-1 line-clamp-1 text-[13px] text-secondary">
                                {item.message}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2.5">
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusBadgeClass(
                                  item.status,
                                )}`}
                              >
                                {item.status}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedInquiryId(item.id)
                                  setActiveTab('inquiries')
                                }}
                                className="text-[13px] font-medium text-foreground hover:text-accent-text"
                              >
                                Open →
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* Recent Activities */}
                  <section className="space-y-4 rounded-[14px] border border-line bg-surface p-5 lg:col-span-5">
                    <div>
                      <h2 className="font-display text-[17px] font-bold text-foreground">
                        Recent Activities
                      </h2>
                      <p className="text-[12.5px] text-secondary">Live admin &amp; workspace activity log</p>
                    </div>

                    {!overview?.recentActivities?.length ? (
                      <p className="rounded-[10px] border border-dashed border-line py-8 text-center text-[14px] text-secondary">
                        Activity updates will appear here as you manage projects, team, blogs and inquiries.
                      </p>
                    ) : (
                      <ol className="divide-y divide-line border-t border-line">
                        {overview.recentActivities.slice(0, 7).map((act) => (
                          <li key={act.id} className="flex items-start gap-3 py-3">
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${activityDotClass(act.category)}`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[13.5px] font-semibold text-foreground">{act.action}</p>
                              {act.detail && (
                                <p className="truncate text-[12.5px] text-secondary">{act.detail}</p>
                              )}
                              <p className="mt-0.5 text-[11.5px] text-secondary/80">
                                {formatDate(act.createdAt)}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                </div>
              </div>
            )}

            {/* ==================== TAB 2: INQUIRIES ==================== */}
            {activeTab === 'inquiries' && (
              <div className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <input
                    type="search"
                    value={inquirySearch}
                    onChange={(e) => setInquirySearch(e.target.value)}
                    placeholder="Search by name, email, service or message..."
                    aria-label="Search inquiries"
                    className={`${inputCls} sm:max-w-sm`}
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {['all', 'new', 'replied', 'converted', 'archived'].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setInquiryFilter(status)}
                        className={`min-h-[38px] rounded-[8px] px-3 text-[13px] font-medium capitalize transition-colors ${
                          inquiryFilter === status
                            ? 'bg-brand font-semibold text-navy'
                            : 'border border-line bg-surface text-secondary hover:text-foreground'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                {!filteredInquiries.length ? (
                  <div className="rounded-[14px] border border-line bg-surface p-8 text-center text-[14.5px] text-secondary">
                    No matching inquiries found.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-surface lg:col-span-5">
                      {filteredInquiries.map((item) => {
                        const active = selectedInquiry?.id === item.id
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedInquiryId(item.id)}
                              className={`block w-full p-4 text-left transition-colors ${
                                active ? 'bg-brand/10' : 'hover:bg-canvas/50'
                              }`}
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-display text-[15px] font-bold text-foreground">
                                  {item.name}
                                </span>
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10.5px] font-semibold uppercase ${statusBadgeClass(
                                    item.status,
                                  )}`}
                                >
                                  {item.status}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[12.5px] text-secondary">
                                {item.service || 'General'} · {item.email}
                              </p>
                              <p className="mt-1.5 line-clamp-2 text-[13px] text-secondary">
                                {item.message}
                              </p>
                            </button>
                          </li>
                        )
                      })}
                    </ul>

                    {selectedInquiry && (
                      <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-7">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                          <div>
                            <h2 className="font-display text-xl font-bold text-foreground">
                              {selectedInquiry.name}
                            </h2>
                            <p className="mt-0.5 text-[13.5px] text-secondary">
                              {selectedInquiry.email}
                              {selectedInquiry.phone ? ` · ${selectedInquiry.phone}` : ''}
                            </p>
                            <p className="mt-1 text-[12px] text-secondary">
                              Received: {formatDate(selectedInquiry.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {selectedInquiry.status !== 'converted' && (
                              <button
                                type="button"
                                onClick={() => handleInquiryStatus(selectedInquiry.id, 'converted')}
                                className="min-h-[36px] rounded-[8px] bg-emerald-500 px-3 text-[12.5px] font-semibold text-navy"
                              >
                                Mark Converted
                              </button>
                            )}
                            {selectedInquiry.status !== 'replied' && (
                              <button
                                type="button"
                                onClick={() => handleInquiryStatus(selectedInquiry.id, 'replied')}
                                className="min-h-[36px] rounded-[8px] bg-brand px-3 text-[12.5px] font-semibold text-navy"
                              >
                                Mark Replied
                              </button>
                            )}
                            {selectedInquiry.status !== 'archived' && (
                              <button
                                type="button"
                                onClick={() => handleInquiryStatus(selectedInquiry.id, 'archived')}
                                className="min-h-[36px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-foreground"
                              >
                                Archive
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleInquiryDelete(selectedInquiry.id)}
                              className="min-h-[36px] rounded-[8px] border border-rose-400/40 px-3 text-[12.5px] font-medium text-rose-400 [html[data-theme='light']_&]:text-rose-700"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <dl className="grid grid-cols-1 gap-3 text-[13.5px] sm:grid-cols-2">
                          <div>
                            <dt className="text-secondary">Service</dt>
                            <dd className="font-medium text-foreground">{selectedInquiry.service || '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-secondary">Company</dt>
                            <dd className="font-medium text-foreground">{selectedInquiry.company || '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-secondary">Industry</dt>
                            <dd className="font-medium text-foreground">{selectedInquiry.industry || '—'}</dd>
                          </div>
                          <div>
                            <dt className="text-secondary">Budget</dt>
                            <dd className="font-medium text-foreground">{selectedInquiry.budget || '—'}</dd>
                          </div>
                        </dl>

                        <div className="rounded-[10px] border border-line bg-canvas p-4">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                            Project Details
                          </p>
                          <p className="mt-2 whitespace-pre-wrap text-[14.5px] leading-relaxed text-foreground">
                            {selectedInquiry.message}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <a
                            href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(`Re: ${selectedInquiry.service || 'Your Project Inquiry'} — ${brand.name}`)}`}
                            className="inline-flex min-h-[42px] items-center justify-center rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy"
                          >
                            Reply via Email ↗
                          </a>
                          {selectedInquiry.phone && (
                            <a
                              href={`https://wa.me/${selectedInquiry.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[42px] items-center justify-center rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-foreground"
                            >
                              Open WhatsApp ↗
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 3: PROJECTS ==================== */}
            {activeTab === 'projects' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[14px] text-secondary">
                    Manage portfolio entries stored in MongoDB Atlas with Cloudinary image uploads.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (projectEditorOpen && !editingProjectId) {
                        setProjectEditorOpen(false)
                      } else {
                        openCreateProject()
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
                  >
                    <span>{projectEditorOpen ? 'Close Form' : '+ Add Project'}</span>
                  </button>
                </div>

                {projectEditorOpen && (
                  <form
                    onSubmit={handleSaveProject}
                    className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6"
                  >
                    <h2 className="font-display text-[18px] font-bold text-foreground">
                      {editingProjectId ? 'Edit Project' : 'Create New Project'}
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
                          value={projectForm.title}
                          onChange={(e) => setProjectForm((f) => ({ ...f, title: e.target.value }))}
                          placeholder="e.g. Apex Dental Clinic"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="proj-category" className="mb-1 block text-[13px] font-medium text-foreground">
                          Category
                        </label>
                        <select
                          id="proj-category"
                          value={projectForm.category}
                          onChange={(e) => setProjectForm((f) => ({ ...f, category: e.target.value }))}
                          className={inputCls}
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
                          value={projectForm.industry}
                          onChange={(e) => setProjectForm((f) => ({ ...f, industry: e.target.value }))}
                          placeholder="e.g. Healthcare & Dental"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="proj-type" className="mb-1 block text-[13px] font-medium text-foreground">
                          Project Type
                        </label>
                        <select
                          id="proj-type"
                          value={projectForm.projectType}
                          onChange={(e) => setProjectForm((f) => ({ ...f, projectType: e.target.value }))}
                          className={inputCls}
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
                          value={projectForm.live}
                          onChange={(e) => setProjectForm((f) => ({ ...f, live: e.target.value }))}
                          placeholder="https://example.com"
                          className={inputCls}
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
                            value={projectForm.coverImage}
                            onChange={(e) => setProjectForm((f) => ({ ...f, coverImage: e.target.value }))}
                            placeholder="https://res.cloudinary.com/..."
                            className={inputCls}
                          />
                          <label className="inline-flex h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-accent-text hover:bg-canvas">
                            <span>{uploadingCover ? 'Uploading...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingCover}
                              onChange={handleProjectCoverUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {projectForm.coverImage && (
                      <div className="overflow-hidden rounded-[10px] border border-line bg-canvas p-2">
                        <img
                          src={projectForm.coverImage}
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
                        value={projectForm.shortDescription}
                        onChange={(e) => setProjectForm((f) => ({ ...f, shortDescription: e.target.value }))}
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
                          value={projectForm.deliverables}
                          onChange={(e) => setProjectForm((f) => ({ ...f, deliverables: e.target.value }))}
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
                          value={projectForm.tags}
                          onChange={(e) => setProjectForm((f) => ({ ...f, tags: e.target.value }))}
                          placeholder="React, Node.js, MongoDB"
                          className={inputCls}
                        />

                        <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-[14px] font-medium text-foreground">
                          <input
                            type="checkbox"
                            checked={projectForm.featured}
                            onChange={(e) => setProjectForm((f) => ({ ...f, featured: e.target.checked }))}
                            className="h-4 w-4 accent-[#22D3EE]"
                          />
                          <span>Feature on Homepage</span>
                        </label>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={projectBusy}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
                      >
                        {projectBusy ? 'Saving...' : editingProjectId ? 'Save Changes' : 'Create Project'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setProjectEditorOpen(false)}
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
                          onClick={() => openEditProject(proj)}
                          className="text-accent-text hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(proj)}
                          className="text-rose-400 hover:underline [html[data-theme='light']_&]:text-rose-700"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== TAB 4: TEAM MEMBERS ==================== */}
            {activeTab === 'team' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[14px] text-secondary">
                    Manage verified agency team members stored in MongoDB Atlas.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (teamEditorOpen && !editingTeamId) {
                        setTeamEditorOpen(false)
                      } else {
                        openCreateTeam()
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
                  >
                    <span>{teamEditorOpen ? 'Close Form' : '+ Add Team Member'}</span>
                  </button>
                </div>

                {teamEditorOpen && (
                  <form
                    onSubmit={handleSaveTeam}
                    className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6"
                  >
                    <h2 className="font-display text-[18px] font-bold text-foreground">
                      {editingTeamId ? 'Edit Team Member' : 'Add Team Member'}
                    </h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="team-name" className="mb-1 block text-[13px] font-medium text-foreground">
                          Full Name *
                        </label>
                        <input
                          id="team-name"
                          type="text"
                          required
                          value={teamForm.fullName}
                          onChange={(e) => setTeamForm((f) => ({ ...f, fullName: e.target.value }))}
                          placeholder="Full name"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="team-role" className="mb-1 block text-[13px] font-medium text-foreground">
                          Designation *
                        </label>
                        <input
                          id="team-role"
                          type="text"
                          required
                          value={teamForm.designation}
                          onChange={(e) => setTeamForm((f) => ({ ...f, designation: e.target.value }))}
                          placeholder="e.g. UI/UX Designer"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="team-photo" className="mb-1 block text-[13px] font-medium text-foreground">
                          Portrait Photo URL (or Upload to Cloudinary)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="team-photo"
                            type="text"
                            value={teamForm.photo}
                            onChange={(e) => setTeamForm((f) => ({ ...f, photo: e.target.value }))}
                            placeholder="https://res.cloudinary.com/..."
                            className={inputCls}
                          />
                          <label className="inline-flex h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-accent-text hover:bg-canvas">
                            <span>{uploadingTeamPhoto ? 'Uploading...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingTeamPhoto}
                              onChange={handleTeamPhotoUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="team-expertise" className="mb-1 block text-[13px] font-medium text-foreground">
                          Expertise (comma-separated)
                        </label>
                        <input
                          id="team-expertise"
                          type="text"
                          value={teamForm.expertise}
                          onChange={(e) => setTeamForm((f) => ({ ...f, expertise: e.target.value }))}
                          placeholder="Figma, Brand Identity, Web UI"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="team-linkedin" className="mb-1 block text-[13px] font-medium text-foreground">
                          LinkedIn URL (Optional)
                        </label>
                        <input
                          id="team-linkedin"
                          type="url"
                          value={teamForm.linkedin}
                          onChange={(e) => setTeamForm((f) => ({ ...f, linkedin: e.target.value }))}
                          placeholder="https://linkedin.com/in/..."
                          className={inputCls}
                        />
                      </div>

                      <div className="flex items-end pb-2">
                        <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px] font-medium text-foreground">
                          <input
                            type="checkbox"
                            checked={teamForm.published}
                            onChange={(e) => setTeamForm((f) => ({ ...f, published: e.target.checked }))}
                            className="h-4 w-4 accent-[#22D3EE]"
                          />
                          <span>Published on Team Page</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="team-bio" className="mb-1 block text-[13px] font-medium text-foreground">
                        Short Bio
                      </label>
                      <textarea
                        id="team-bio"
                        rows={3}
                        value={teamForm.bio}
                        onChange={(e) => setTeamForm((f) => ({ ...f, bio: e.target.value }))}
                        placeholder="Short professional introduction..."
                        className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
                      />
                    </div>

                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={teamBusy}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
                      >
                        {teamBusy ? 'Saving...' : editingTeamId ? 'Save Changes' : 'Add Member'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeamEditorOpen(false)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-4 text-[14px] font-medium text-secondary hover:text-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(overview?.teamMembers || []).map((member) => (
                    <article
                      key={member.id}
                      className="flex flex-col justify-between overflow-hidden rounded-[14px] border border-line bg-surface"
                    >
                      <div className="p-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[12px] border border-line bg-navy">
                            {member.photo ? (
                              <img
                                src={member.photo}
                                alt={member.fullName}
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="grid h-full place-content-center font-display text-sm font-bold text-accent-text">
                                {member.fullName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate font-display text-[16px] font-bold text-foreground">
                              {member.fullName}
                            </h3>
                            <p className="truncate text-[13px] text-accent-text">{member.designation}</p>
                            <span className="text-[11px] font-medium text-secondary">
                              {member.published ? 'Published' : 'Hidden'}
                            </span>
                          </div>
                        </div>
                        {member.bio && (
                          <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-secondary">
                            {member.bio}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] font-medium">
                        <button
                          type="button"
                          onClick={() => openEditTeam(member)}
                          className="text-accent-text hover:underline"
                        >
                          Edit
                        </button>
                        {!member.isFounder && (
                          <button
                            type="button"
                            onClick={() => handleDeleteTeam(member)}
                            className="text-rose-400 hover:underline [html[data-theme='light']_&]:text-rose-700"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== TAB 5: BLOGS ==================== */}
            {activeTab === 'blogs' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[14px] text-secondary">
                    Write drafts and publish SEO articles directly to MongoDB Atlas.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (blogEditorOpen && !editingBlogId) {
                        setBlogEditorOpen(false)
                      } else {
                        openWriteBlog()
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
                  >
                    <span>{blogEditorOpen ? 'Close Editor' : '+ Write Blog'}</span>
                  </button>
                </div>

                {blogEditorOpen && (
                  <form
                    onSubmit={handleSaveBlog}
                    className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6"
                  >
                    <h2 className="font-display text-[18px] font-bold text-foreground">
                      {editingBlogId ? 'Edit Blog Article' : 'Write New Blog Article'}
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
                          value={blogForm.title}
                          onChange={(e) => setBlogForm((f) => ({ ...f, title: e.target.value }))}
                          placeholder="e.g. How AI Automation Simplifies Small Business Leads"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="blog-cat" className="mb-1 block text-[13px] font-medium text-foreground">
                          Category
                        </label>
                        <select
                          id="blog-cat"
                          value={blogForm.category}
                          onChange={(e) => setBlogForm((f) => ({ ...f, category: e.target.value }))}
                          className={inputCls}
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
                          value={blogForm.status}
                          onChange={(e) => setBlogForm((f) => ({ ...f, status: e.target.value }))}
                          className={inputCls}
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
                          value={blogForm.readingTime}
                          onChange={(e) => setBlogForm((f) => ({ ...f, readingTime: e.target.value }))}
                          placeholder="5 min read"
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label htmlFor="blog-cover" className="mb-1 block text-[13px] font-medium text-foreground">
                          Cover Image URL (or Upload)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="blog-cover"
                            type="text"
                            value={blogForm.coverImage}
                            onChange={(e) => setBlogForm((f) => ({ ...f, coverImage: e.target.value }))}
                            placeholder="https://res.cloudinary.com/..."
                            className={inputCls}
                          />
                          <label className="inline-flex h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-accent-text hover:bg-canvas">
                            <span>{uploadingBlogCover ? 'Uploading...' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingBlogCover}
                              onChange={handleBlogCoverUpload}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="blog-excerpt" className="mb-1 block text-[13px] font-medium text-foreground">
                        Short Excerpt
                      </label>
                      <textarea
                        id="blog-excerpt"
                        rows={2}
                        value={blogForm.excerpt}
                        onChange={(e) => setBlogForm((f) => ({ ...f, excerpt: e.target.value }))}
                        placeholder="Brief summary for search results and blog cards..."
                        className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
                      />
                    </div>

                    <div>
                      <label htmlFor="blog-content" className="mb-1 block text-[13px] font-medium text-foreground">
                        Article Content
                      </label>
                      <textarea
                        id="blog-content"
                        rows={6}
                        value={blogForm.content}
                        onChange={(e) => setBlogForm((f) => ({ ...f, content: e.target.value }))}
                        placeholder="Write your article body here..."
                        className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] leading-relaxed text-foreground outline-none focus:border-brand"
                      />
                    </div>

                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={blogBusy}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
                      >
                        {blogBusy ? 'Saving...' : editingBlogId ? 'Save Article' : 'Create Article'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlogEditorOpen(false)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-4 text-[14px] font-medium text-secondary hover:text-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {!overview?.blogs?.length ? (
                  <div className="rounded-[14px] border border-line bg-surface p-8 text-center text-[14.5px] text-secondary">
                    No blogs saved in MongoDB yet. Click <strong className="text-foreground">+ Write Blog</strong> to create your first article.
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
                            onClick={() => handleToggleBlogStatus(post)}
                            className="rounded-[8px] border border-line-strong px-3 py-1.5 text-foreground hover:border-brand hover:text-accent-text"
                          >
                            {post.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditBlog(post)}
                            className="text-accent-text hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBlog(post)}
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
            )}

            {/* ==================== TAB 6: CLOUDINARY MEDIA ==================== */}
            {activeTab === 'media' && (
              <div className="space-y-6">
                <div className="rounded-[14px] border border-line bg-surface p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[18px] font-bold text-foreground">
                        Cloudinary Image Upload
                      </h2>
                      <p className="mt-1 text-[14px] text-secondary">
                        Upload portfolio screenshots, blog covers or team portraits directly to Cloudinary and copy the secure HTTPS URL.
                      </p>
                    </div>
                    <span className="rounded-md border border-line px-2.5 py-1 text-[12px] font-semibold text-accent-text">
                      Status: {overview?.system?.cloudinary === 'configured' ? 'Connected' : 'Not Configured'}
                    </span>
                  </div>

                  <label className="mt-5 flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-line-strong bg-canvas/60 p-6 text-center transition-colors hover:border-brand">
                    <span className="font-display text-[15.5px] font-bold text-foreground">
                      {mediaUploading ? 'Uploading to Cloudinary...' : 'Click to select an image (PNG, JPG, WebP)'}
                    </span>
                    <span className="mt-1 text-[13px] text-secondary">
                      Maximum size: 5 MB · Stored in folder syed-ahmad-digital
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={mediaUploading}
                      onChange={handleStandaloneMediaUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {uploadedAssets.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">
                      Uploaded This Session ({uploadedAssets.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {uploadedAssets.map((asset) => (
                        <div
                          key={asset.publicId}
                          className="overflow-hidden rounded-[12px] border border-line bg-surface"
                        >
                          <img
                            src={asset.url}
                            alt={asset.publicId}
                            className="aspect-[16/10] w-full object-cover"
                          />
                          <div className="space-y-2 p-3.5">
                            <p className="truncate text-[12px] text-secondary">{asset.publicId}</p>
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(asset.url)}
                              className="min-h-[36px] w-full rounded-[8px] border border-line-strong text-[12.5px] font-semibold text-foreground hover:border-brand hover:text-accent-text"
                            >
                              {copiedUrl === asset.url ? 'Copied URL!' : 'Copy Secure URL'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 7: SETTINGS ==================== */}
            {activeTab === 'settings' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-5">
                  <h2 className="font-display text-[18px] font-bold text-foreground">
                    Account &amp; System Info
                  </h2>
                  <dl className="divide-y divide-line text-[14px]">
                    <div className="py-3">
                      <dt className="text-[12px] uppercase tracking-wider text-secondary">Admin Name</dt>
                      <dd className="mt-0.5 font-semibold text-foreground">{admin?.name || 'Syed Ahmad Mohayyudin'}</dd>
                    </div>
                    <div className="py-3">
                      <dt className="text-[12px] uppercase tracking-wider text-secondary">Admin Email</dt>
                      <dd className="mt-0.5 font-semibold text-foreground">{admin?.email || 'syedahmaddigital@gmail.com'}</dd>
                    </div>
                    <div className="py-3">
                      <dt className="text-[12px] uppercase tracking-wider text-secondary">Last Login</dt>
                      <dd className="mt-0.5 text-foreground">{formatDate(admin?.lastLoginAt)}</dd>
                    </div>
                    <div className="py-3">
                      <dt className="text-[12px] uppercase tracking-wider text-secondary">MongoDB Atlas</dt>
                      <dd className="mt-0.5 font-semibold text-accent-text">
                        {overview?.system?.db || 'connected'} ({overview?.system?.database || 'syed_ahmad_digital'})
                      </dd>
                    </div>
                    <div className="py-3">
                      <dt className="text-[12px] uppercase tracking-wider text-secondary">Cloudinary</dt>
                      <dd className="mt-0.5 font-semibold text-foreground">
                        {overview?.system?.cloudinary === 'configured' ? 'Configured' : 'Not Configured'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <form
                  onSubmit={handlePasswordChange}
                  className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-7"
                >
                  <div>
                    <h2 className="font-display text-[18px] font-bold text-foreground">
                      Update Admin Password
                    </h2>
                    <p className="mt-1 text-[13.5px] text-secondary">
                      Passwords are salted and hashed with scrypt before saving to MongoDB Atlas.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="pwd-current" className="mb-1 block text-[13px] font-medium text-foreground">
                      Current Password
                    </label>
                    <input
                      id="pwd-current"
                      type="password"
                      required
                      value={pwdForm.currentPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pwd-new" className="mb-1 block text-[13px] font-medium text-foreground">
                        New Password (min 8 chars)
                      </label>
                      <input
                        id="pwd-new"
                        type="password"
                        required
                        minLength={8}
                        value={pwdForm.newPassword}
                        onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label htmlFor="pwd-confirm" className="mb-1 block text-[13px] font-medium text-foreground">
                        Confirm New Password
                      </label>
                      <input
                        id="pwd-confirm"
                        type="password"
                        required
                        minLength={8}
                        value={pwdForm.confirmPassword}
                        onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={pwdBusy}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
                  >
                    {pwdBusy ? 'Updating...' : 'Save New Password'}
                  </button>
                </form>
              </div>
            )}
          </main>
        </div>
      </div>
    </>
  )
}
