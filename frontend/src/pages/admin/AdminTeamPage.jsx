import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  createAdminTeamMember,
  deleteAdminTeamMember,
  patchAdminTeamMember,
  reorderAdminTeamMembers,
  updateAdminTeamMember,
  uploadAdminImage,
} from '../../api.js'
import {
  TEAM_DEPARTMENTS,
  TEAM_MEMBER_TYPES,
  WORD_LIMITS,
  adminInputCls,
  countWords,
  limitWords,
  prepareImageForUpload,
  wordCountTone,
} from './adminUtils.js'
import { PERMISSIONS, usePermissions } from './permissions/index.js'
import { ConfirmDialog } from './projects/ProjectModals.jsx'
import { useModalLock } from './useModalLock.js'

const EMPTY_FORM = {
  fullName: '',
  designation: '',
  department: 'Engineering',
  bio: '',
  skills: [],
  experience: '',
  photo: '',
  linkedin: '',
  github: '',
  portfolioUrl: '',
  memberType: 'Employee',
  published: true,
  order: 0,
}

const SUGGESTED_SKILLS = [
  'React',
  'Next.js',
  'Node.js',
  'UI/UX Design',
  'Figma',
  'AI & n8n',
  'Technical SEO',
  'Shopify',
  'Graphic Design',
  'Digital Marketing',
]

function broadcastTeamSync() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem('sa-team-sync', String(Date.now()))
  } catch {
    // Ignore private mode storage errors
  }
  window.dispatchEvent(new Event('sa-team-sync'))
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

function CameraIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h1.9l1.1-1.5h5L13.6 5h1.9A1.5 1.5 0 0 1 17 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5v-8Z" />
      <circle cx="10" cy="10.3" r="2.7" />
    </svg>
  )
}

function memberTypeBadge(type) {
  switch (type) {
    case 'Founder':
      return 'border-brand/45 bg-brand/12 text-accent-text'
    case 'Co-Founder':
      return 'border-sky-400/45 bg-sky-500/12 text-sky-300 [html[data-theme="light"]_&]:text-sky-800'
    case 'Specialist':
      return 'border-indigo-400/40 bg-indigo-500/12 text-indigo-300 [html[data-theme="light"]_&]:text-indigo-700'
    case 'Intern':
      return 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    default:
      return 'border-line-strong bg-canvas text-foreground'
  }
}

function TeamMemberModal({
  open,
  editing,
  form,
  setForm,
  busy,
  uploadingPhoto,
  onUploadPhoto,
  onSubmit,
  onClose,
}) {
  const [skillInput, setSkillInput] = useState('')

  useModalLock(open, onClose)

  if (!open || typeof document === 'undefined') return null

  const skills = Array.isArray(form.skills) ? form.skills : []

  const addSkills = (raw) => {
    const items = String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (!items.length) return
    setForm((prev) => {
      const existing = Array.isArray(prev.skills) ? prev.skills : []
      const merged = [...existing]
      items.forEach((skill) => {
        if (!merged.some((item) => item.toLowerCase() === skill.toLowerCase())) {
          merged.push(skill)
        }
      })
      return { ...prev, skills: merged }
    })
    setSkillInput('')
  }

  const removeSkill = (skill) => {
    setForm((prev) => ({
      ...prev,
      skills: (prev.skills || []).filter((s) => s !== skill),
    }))
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="team-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#080F1C]/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] border border-line bg-canvas text-foreground shadow-[0_28px_72px_rgba(0,0,0,0.5)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h2 id="team-modal-title" className="font-display text-[18px] font-bold">
              {editing ? 'Edit Team Member' : 'Add Team Member'}
            </h2>
            <p className="text-[12.5px] text-secondary">
              Profile details, photo, skills, social links, and visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team form"
            className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line text-secondary hover:text-foreground"
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div data-lenis-prevent className="admin-scroll flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
            {/* Profile Picture Uploader (Mobile Camera & Gallery Ready) */}
            <div className="flex flex-col items-center gap-4 rounded-[12px] border border-line bg-surface/60 p-4 sm:flex-row">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[14px] border border-line bg-navy">
                {form.photo ? (
                  <img
                    src={form.photo}
                    alt={form.fullName || 'Team member preview'}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="grid h-full w-full place-content-center text-secondary">
                    <CameraIcon className="h-7 w-7 opacity-70" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 text-center sm:text-left">
                <p className="text-[14px] font-semibold text-foreground">Profile Picture</p>
                <p className="mt-0.5 text-[12px] text-secondary">
                  Upload from phone gallery, camera, or laptop. Large photos are optimized automatically.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[9px] bg-brand px-3.5 text-[13px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]">
                    <CameraIcon className="h-4 w-4" />
                    <span>
                      {uploadingPhoto
                        ? 'Uploading...'
                        : form.photo
                          ? 'Change Photo'
                          : 'Upload Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={onUploadPhoto}
                      className="sr-only"
                    />
                  </label>

                  {form.photo && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, photo: '' }))}
                      className="min-h-[40px] rounded-[9px] border border-line-strong px-3 text-[12.5px] font-medium text-rose-400 hover:bg-rose-500/10"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Identity & Role */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="tm-name" className="mb-1 block text-[13px] font-medium text-foreground">
                  Full Name *
                </label>
                <input
                  id="tm-name"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="e.g. Syed Ahmad Mohayyudin"
                  className={adminInputCls}
                />
              </div>

              <div>
                <label htmlFor="tm-designation" className="mb-1 block text-[13px] font-medium text-foreground">
                  Designation *
                </label>
                <input
                  id="tm-designation"
                  type="text"
                  required
                  value={form.designation}
                  onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                  placeholder="e.g. Lead Developer, UI/UX Designer"
                  className={adminInputCls}
                />
              </div>

              <div>
                <label htmlFor="tm-dept" className="mb-1 block text-[13px] font-medium text-foreground">
                  Department
                </label>
                <select
                  id="tm-dept"
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  className={adminInputCls}
                >
                  {TEAM_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tm-exp" className="mb-1 block text-[13px] font-medium text-foreground">
                  Experience
                </label>
                <input
                  id="tm-exp"
                  type="text"
                  value={form.experience}
                  onChange={(e) => setForm((f) => ({ ...f, experience: e.target.value }))}
                  placeholder="e.g. 4+ Years"
                  className={adminInputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <span className="mb-1 block text-[13px] font-medium text-foreground">
                  Member Role Type
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {TEAM_MEMBER_TYPES.map((type) => {
                    const active = form.memberType === type
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, memberType: type }))}
                        className={`h-[42px] rounded-[9px] border px-2 text-[12.5px] font-semibold transition-colors ${
                          active
                            ? 'border-brand bg-brand/15 text-accent-text'
                            : 'border-line-strong bg-canvas text-secondary hover:text-foreground'
                        }`}
                      >
                        {type}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Biography */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor="tm-bio" className="text-[13px] font-medium text-foreground">
                  Biography
                </label>
                <span className={`text-[11.5px] tabular-nums ${wordCountTone(countWords(form.bio), WORD_LIMITS.teamBio)}`}>
                  {countWords(form.bio)} / {WORD_LIMITS.teamBio} words
                </span>
              </div>
              <textarea
                id="tm-bio"
                rows={3}
                value={form.bio}
                onChange={(e) =>
                  setForm((f) => ({ ...f, bio: limitWords(e.target.value, WORD_LIMITS.teamBio) }))
                }
                placeholder="Short professional biography and role focus..."
                className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
              />
            </div>

            {/* Skills Chips */}
            <div>
              <label htmlFor="tm-skills" className="mb-1 block text-[13px] font-medium text-foreground">
                Skills
              </label>
              <div className="flex gap-2">
                <input
                  id="tm-skills"
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault()
                      addSkills(skillInput)
                    }
                  }}
                  placeholder="Type a skill and press Enter (e.g. React, Figma)"
                  className={adminInputCls}
                />
                <button
                  type="button"
                  onClick={() => addSkills(skillInput)}
                  className="h-[44px] shrink-0 rounded-[10px] border border-line-strong bg-surface px-4 text-[13px] font-semibold text-accent-text hover:border-brand"
                >
                  + Add
                </button>
              </div>

              {skills.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-[7px] border border-brand/35 bg-brand/10 px-2.5 py-1 text-[12.5px] font-medium text-foreground"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${skill}`}
                        onClick={() => removeSkill(skill)}
                        className="text-secondary hover:text-rose-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11.5px] text-secondary">Quick add:</span>
                {SUGGESTED_SKILLS.filter(
                  (s) => !skills.some((k) => k.toLowerCase() === s.toLowerCase()),
                )
                  .slice(0, 6)
                  .map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addSkills(s)}
                      className="rounded-md border border-line bg-surface px-2 py-0.5 text-[11.5px] text-secondary hover:border-brand hover:text-foreground"
                    >
                      + {s}
                    </button>
                  ))}
              </div>
            </div>

            {/* Social & Portfolio Links */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="tm-linkedin" className="mb-1 block text-[13px] font-medium text-foreground">
                  LinkedIn
                </label>
                <input
                  id="tm-linkedin"
                  type="url"
                  value={form.linkedin}
                  onChange={(e) => setForm((f) => ({ ...f, linkedin: e.target.value }))}
                  placeholder="https://linkedin.com/in/..."
                  className={adminInputCls}
                />
              </div>

              <div>
                <label htmlFor="tm-github" className="mb-1 block text-[13px] font-medium text-foreground">
                  GitHub
                </label>
                <input
                  id="tm-github"
                  type="url"
                  value={form.github}
                  onChange={(e) => setForm((f) => ({ ...f, github: e.target.value }))}
                  placeholder="https://github.com/..."
                  className={adminInputCls}
                />
              </div>

              <div>
                <label htmlFor="tm-portfolio" className="mb-1 block text-[13px] font-medium text-foreground">
                  Portfolio URL
                </label>
                <input
                  id="tm-portfolio"
                  type="url"
                  value={form.portfolioUrl}
                  onChange={(e) => setForm((f) => ({ ...f, portfolioUrl: e.target.value }))}
                  placeholder="https://..."
                  className={adminInputCls}
                />
              </div>
            </div>

            {/* Visibility & Display Order */}
            <div className="grid grid-cols-1 gap-4 rounded-[12px] border border-line bg-surface/60 p-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[9px] border border-line bg-canvas px-3.5 py-2.5 text-[13.5px] font-medium text-foreground">
                <span>Active on Website</span>
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                  className="h-4 w-4 accent-[#22D3EE]"
                />
              </label>

              <div>
                <label htmlFor="tm-order" className="mb-1 block text-[12.5px] font-medium text-secondary">
                  Display Order
                </label>
                <input
                  id="tm-order"
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                  className={adminInputCls}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap justify-end gap-2.5 border-t border-line bg-surface/50 px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-[9px] border border-line-strong px-4 text-[13.5px] font-medium text-secondary hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || uploadingPhoto}
              className="min-h-[42px] rounded-[9px] bg-brand px-5 text-[13.5px] font-semibold text-navy hover:bg-[#47DEF2] disabled:opacity-55"
            >
              {busy ? 'Saving...' : editing ? 'Save Changes' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export default function AdminTeamPage() {
  const { token, overview, refreshData, notify, setUploadedAssets } = useOutletContext()
  const { can } = usePermissions()
  const [searchParams, setSearchParams] = useSearchParams()
  const canDelete = can(PERMISSIONS.TEAM_DELETE)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const [modalOpen, setModalOpen] = useState(() => searchParams.get('new') === '1')
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [quickUploadingId, setQuickUploadingId] = useState('')
  const [togglingId, setTogglingId] = useState('')
  const [draggedId, setDraggedId] = useState('')
  const [dragOverId, setDragOverId] = useState('')
  const [reordering, setReordering] = useState(false)
  const [localOrder, setLocalOrder] = useState(null)

  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    onConfirm: null,
  })
  const [deleteBusy, setDeleteBusy] = useState(false)

  const allMembers = useMemo(() => {
    const base = overview?.teamMembers || []
    if (!localOrder) return base
    const byId = new Map(base.map((m) => [m.id, m]))
    const ordered = localOrder.map((id) => byId.get(id)).filter(Boolean)
    const remaining = base.filter((m) => !localOrder.includes(m.id))
    return [...ordered, ...remaining]
  }, [overview?.teamMembers, localOrder])

  const hasFilters = Boolean(search.trim() || roleFilter !== 'all' || statusFilter !== 'all')
  const canReorder = !hasFilters && allMembers.length > 1

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allMembers.filter((m) => {
      if (roleFilter !== 'all' && (m.memberType || (m.isFounder ? 'Founder' : 'Employee')) !== roleFilter) {
        return false
      }
      if (statusFilter === 'active' && m.published === false) return false
      if (statusFilter === 'hidden' && m.published !== false) return false
      if (!q) return true
      const skillsText = (m.skills || m.expertise || []).join(' ').toLowerCase()
      return (
        (m.fullName || '').toLowerCase().includes(q) ||
        (m.designation || '').toLowerCase().includes(q) ||
        (m.department || '').toLowerCase().includes(q) ||
        skillsText.includes(q)
      )
    })
  }, [allMembers, search, roleFilter, statusFilter])

  const stats = useMemo(() => {
    const active = allMembers.filter((m) => m.published !== false).length
    const hidden = allMembers.length - active
    const depts = new Set(allMembers.map((m) => m.department).filter(Boolean)).size
    return { total: allMembers.length, active, hidden, depts }
  }, [allMembers])

  const openCreate = () => {
    setEditingId('')
    setForm({ ...EMPTY_FORM, order: allMembers.length })
    setModalOpen(true)
  }

  const openEdit = (member) => {
    setEditingId(member.id)
    setForm({
      fullName: member.fullName || '',
      designation: member.designation || '',
      department: member.department || 'Engineering',
      bio: member.bio || '',
      skills:
        Array.isArray(member.skills) && member.skills.length
          ? member.skills
          : Array.isArray(member.expertise)
            ? member.expertise
            : [],
      experience: member.experience || '',
      photo: member.photo || '',
      linkedin: member.linkedin || '',
      github: member.github || '',
      portfolioUrl: member.portfolioUrl || '',
      memberType: member.memberType || (member.isFounder ? 'Founder' : 'Employee'),
      published: member.published !== false,
      order: typeof member.order === 'number' ? member.order : 0,
    })
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingId('')
    setForm(EMPTY_FORM)
    if (searchParams.get('new')) setSearchParams({}, { replace: true })
  }

  const handleModalPhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 20 * 1024 * 1024) {
      notify('error', 'Please select an image smaller than 20 MB.')
      return
    }
    setUploadingPhoto(true)
    try {
      const optimizedDataUrl = await prepareImageForUpload(file, 1400)
      const res = await uploadAdminImage(token, {
        file: optimizedDataUrl,
        folder: 'syed-ahmad-digital/team',
      })
      setForm((prev) => ({ ...prev, photo: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', 'Profile picture uploaded.')
    } catch (err) {
      notify('error', err.message || 'Image upload failed.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  // 1-Tap Mobile & Desktop Quick Photo Change directly on member card
  const handleQuickPhotoChange = async (e, member) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 20 * 1024 * 1024) {
      notify('error', 'Please select an image smaller than 20 MB.')
      return
    }
    setQuickUploadingId(member.id)
    try {
      const optimizedDataUrl = await prepareImageForUpload(file, 1400)
      const uploaded = await uploadAdminImage(token, {
        file: optimizedDataUrl,
        folder: 'syed-ahmad-digital/team',
      })
      await patchAdminTeamMember(token, member.id, { photo: uploaded.media.url })
      setUploadedAssets((prev) => [uploaded.media, ...prev])
      broadcastTeamSync()
      await refreshData()
      notify('ok', `Updated ${member.fullName}'s photo — live on website.`)
    } catch (err) {
      notify('error', err.message || 'Could not update profile picture.')
    } finally {
      setQuickUploadingId('')
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!token || busy) return
    if (!form.fullName.trim() || !form.designation.trim()) {
      notify('error', 'Full name and designation are required.')
      return
    }
    setBusy(true)
    try {
      const payload = {
        ...form,
        expertise: form.skills,
        isFounder: form.memberType === 'Founder',
      }
      if (editingId) {
        const res = await updateAdminTeamMember(token, editingId, payload)
        notify('ok', `Updated "${res.teamMember.fullName}" — live on website.`)
      } else {
        const res = await createAdminTeamMember(token, payload)
        notify('ok', `Added "${res.teamMember.fullName}" to your team.`)
      }
      broadcastTeamSync()
      closeModal()
      await refreshData()
    } catch (err) {
      notify('error', err.message || 'Could not save team member.')
    } finally {
      setBusy(false)
    }
  }

  const handleToggleActive = async (member) => {
    if (!token || togglingId) return
    const nextPublished = member.published === false
    setTogglingId(member.id)
    try {
      await patchAdminTeamMember(token, member.id, { published: nextPublished })
      broadcastTeamSync()
      await refreshData()
      notify(
        'ok',
        nextPublished
          ? `${member.fullName} is now Active on the website.`
          : `${member.fullName} is now Hidden from the website.`,
      )
    } catch (err) {
      notify('error', err.message || 'Could not update visibility.')
    } finally {
      setTogglingId('')
    }
  }

  const requestDelete = (member) => {
    setConfirmState({
      open: true,
      title: 'Delete Team Member?',
      description: `Are you sure you want to permanently remove "${member.fullName}" from your team directory?`,
      onConfirm: async () => {
        setDeleteBusy(true)
        try {
          await deleteAdminTeamMember(token, member.id)
          broadcastTeamSync()
          setConfirmState((s) => ({ ...s, open: false }))
          await refreshData()
          notify('ok', `Removed "${member.fullName}".`)
        } catch (err) {
          notify('error', err.message || 'Could not delete team member.')
        } finally {
          setDeleteBusy(false)
        }
      },
    })
  }

  // Drag & Drop + Touch Button Reordering
  const persistOrder = async (nextIds) => {
    setLocalOrder(nextIds)
    setReordering(true)
    try {
      await reorderAdminTeamMembers(token, nextIds)
      broadcastTeamSync()
      await refreshData()
      setLocalOrder(null)
      notify('ok', 'Team display order saved.')
    } catch (err) {
      setLocalOrder(null)
      notify('error', err.message || 'Could not save display order.')
    } finally {
      setReordering(false)
    }
  }

  const moveMember = (fromIdx, toIdx) => {
    if (!canReorder || reordering || fromIdx === toIdx) return
    if (toIdx < 0 || toIdx >= allMembers.length) return
    const nextIds = allMembers.map((m) => m.id)
    const [moved] = nextIds.splice(fromIdx, 1)
    nextIds.splice(toIdx, 0, moved)
    persistOrder(nextIds)
  }

  const handleDragStart = (e, id) => {
    if (!canReorder || reordering) return
    setDraggedId(id)
    e.dataTransfer.effectAllowed = 'move'
    try {
      e.dataTransfer.setData('text/plain', id)
    } catch {
      // Ignore synthetic drag errors
    }
  }

  const handleDragOver = (e, id) => {
    if (!canReorder || !draggedId || draggedId === id) return
    e.preventDefault()
    if (dragOverId !== id) setDragOverId(id)
  }

  const handleDrop = (e, targetId) => {
    e.preventDefault()
    const sourceId = draggedId || e.dataTransfer.getData('text/plain')
    setDraggedId('')
    setDragOverId('')
    if (!canReorder || !sourceId || sourceId === targetId) return
    const fromIdx = allMembers.findIndex((m) => m.id === sourceId)
    const toIdx = allMembers.findIndex((m) => m.id === targetId)
    if (fromIdx !== -1 && toIdx !== -1) moveMember(fromIdx, toIdx)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-[20px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[22px]">
            Team Management
          </h2>
          <p className="mt-0.5 text-[13.5px] text-secondary">
            Manage team profiles, roles, skills, display order, and tap any portrait to update photos from mobile or desktop.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
        >
          <span>+ Add Team Member</span>
        </button>
      </div>

      {/* Compact Stats */}
      <section aria-label="Team statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
            Total Members
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.total}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400 [html[data-theme='light']_&]:text-emerald-700">
            Active on Site
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.active}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-400 [html[data-theme='light']_&]:text-amber-700">
            Hidden
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.hidden}
          </p>
        </div>
        <div className="rounded-[12px] border border-line bg-surface px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text">
            Departments
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {stats.depts}
          </p>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section className="flex flex-col gap-2.5 rounded-[12px] border border-line bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, role, skill..."
            aria-label="Search team members"
            className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3.5 text-[14px] text-foreground outline-none placeholder:text-secondary/70 focus:border-brand"
          />

          <select
            aria-label="Filter by member role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none focus:border-brand"
          >
            <option value="all">All Roles</option>
            {TEAM_MEMBER_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by visibility"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-[40px] w-full rounded-[9px] border border-line-strong bg-canvas px-3 text-[13.5px] text-foreground outline-none focus:border-brand"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setRoleFilter('all')
              setStatusFilter('all')
            }}
            className="h-[40px] shrink-0 rounded-[9px] border border-line px-3.5 text-[13px] font-medium text-accent-text hover:border-brand"
          >
            Reset
          </button>
        )}
      </section>

      {/* Team Members Grid */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-[12px] border border-line bg-surface px-5 py-12 text-center">
          <p className="font-display text-[17px] font-bold text-foreground">
            {hasFilters ? 'No team members match your filters.' : 'No team members added yet.'}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-[14px] text-secondary">
            {hasFilters
              ? 'Try clearing your search or filters.'
              : 'Add your first team profile to publish on the website.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredMembers.map((member, idx) => {
            const roleType = member.memberType || (member.isFounder ? 'Founder' : 'Employee')
            const isActive = member.published !== false
            const skills = member.skills?.length ? member.skills : member.expertise || []
            const isQuickUploading = quickUploadingId === member.id
            const isDragOver = dragOverId === member.id
            const isDragging = draggedId === member.id

            return (
              <article
                key={member.id}
                draggable={canReorder && !reordering}
                onDragStart={(e) => handleDragStart(e, member.id)}
                onDragOver={(e) => handleDragOver(e, member.id)}
                onDrop={(e) => handleDrop(e, member.id)}
                onDragEnd={() => {
                  setDraggedId('')
                  setDragOverId('')
                }}
                className={`flex flex-col justify-between rounded-[14px] border bg-surface transition-all ${
                  isDragOver
                    ? 'border-brand ring-2 ring-brand/40'
                    : 'border-line'
                } ${isDragging ? 'opacity-50' : ''}`}
              >
                <div className="space-y-3.5 p-4">
                  {/* Top Row: Avatar with 1-Tap Mobile Camera Button + Identity */}
                  <div className="flex items-start gap-3.5">
                    <div className="relative shrink-0">
                      <div className="h-[72px] w-[72px] overflow-hidden rounded-[12px] border border-line bg-navy">
                        {member.photo ? (
                          <img
                            src={member.photo}
                            alt={member.fullName}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="grid h-full place-content-center font-display text-base font-bold text-accent-text">
                            {(member.fullName || 'TM').slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>

                      {/* 1-Tap Photo Upload Button directly on Portrait (Mobile Friendly) */}
                      <label
                        title={`Change ${member.fullName}'s photo`}
                        className="absolute -bottom-1.5 -right-1.5 grid h-8 w-8 cursor-pointer place-content-center rounded-full border-2 border-surface bg-brand text-navy shadow-md transition-transform active:scale-95 hover:bg-[#47DEF2]"
                      >
                        {isQuickUploading ? (
                          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
                        ) : (
                          <CameraIcon className="h-3.5 w-3.5" />
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          aria-label={`Change photo for ${member.fullName}`}
                          disabled={isQuickUploading}
                          onChange={(e) => handleQuickPhotoChange(e, member)}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-[16px] font-bold text-foreground">
                            {member.fullName}
                          </h3>
                          <p className="truncate text-[13px] font-medium text-accent-text">
                            {member.designation}
                          </p>
                        </div>

                        {canReorder && (
                          <span
                            title="Drag to reorder"
                            className="hidden cursor-grab text-secondary hover:text-foreground sm:inline-block"
                          >
                            <GripIcon />
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                        <span className={`rounded-md border px-2 py-0.5 ${memberTypeBadge(roleType)}`}>
                          {roleType}
                        </span>
                        {member.department && (
                          <span className="rounded-md border border-line bg-canvas px-2 py-0.5 font-medium text-secondary">
                            {member.department}
                          </span>
                        )}
                        {member.experience && (
                          <span className="rounded-md border border-line bg-canvas px-2 py-0.5 font-medium text-secondary">
                            {member.experience}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Mobile-Friendly Quick Change Photo Strip */}
                  <label className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-dashed border-line-strong bg-canvas/60 px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:border-brand hover:text-accent-text">
                    <CameraIcon className="h-3.5 w-3.5 text-accent-text" />
                    <span>{isQuickUploading ? 'Uploading new photo...' : 'Change Profile Picture'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isQuickUploading}
                      onChange={(e) => handleQuickPhotoChange(e, member)}
                      className="sr-only"
                    />
                  </label>

                  {member.bio && (
                    <p className="line-clamp-2 text-[13px] leading-relaxed text-secondary">
                      {member.bio}
                    </p>
                  )}

                  {skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {skills.slice(0, 5).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-line bg-canvas px-2 py-0.5 text-[11.5px] font-medium text-secondary"
                        >
                          {skill}
                        </span>
                      ))}
                      {skills.length > 5 && (
                        <span className="rounded-md border border-line bg-canvas px-2 py-0.5 text-[11.5px] text-secondary">
                          +{skills.length - 5}
                        </span>
                      )}
                    </div>
                  )}

                  {(member.linkedin || member.github || member.portfolioUrl) && (
                    <div className="flex flex-wrap items-center gap-3 text-[12px] font-medium text-secondary">
                      {member.linkedin && (
                        <a
                          href={member.linkedin}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-accent-text"
                        >
                          LinkedIn ↗
                        </a>
                      )}
                      {member.github && (
                        <a
                          href={member.github}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-accent-text"
                        >
                          GitHub ↗
                        </a>
                      )}
                      {member.portfolioUrl && (
                        <a
                          href={member.portfolioUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-accent-text"
                        >
                          Portfolio ↗
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer: Active/Hidden Switch + Reorder + Edit/Delete */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isActive}
                    disabled={togglingId === member.id}
                    onClick={() => handleToggleActive(member)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-colors disabled:opacity-45 ${
                      isActive
                        ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
                        : 'border-line bg-canvas text-secondary'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors ${
                        isActive ? 'bg-emerald-400' : 'bg-line-strong'
                      }`}
                    >
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full bg-navy transition-transform ${
                          isActive ? 'translate-x-3' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                    <span>{isActive ? 'Active' : 'Hidden'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {canReorder && (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0 || reordering}
                          aria-label={`Move ${member.fullName} up`}
                          onClick={() => moveMember(idx, idx - 1)}
                          className="grid h-8 w-8 place-content-center rounded-[7px] border border-line bg-canvas text-xs text-secondary hover:text-foreground disabled:opacity-30"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === allMembers.length - 1 || reordering}
                          aria-label={`Move ${member.fullName} down`}
                          onClick={() => moveMember(idx, idx + 1)}
                          className="grid h-8 w-8 place-content-center rounded-[7px] border border-line bg-canvas text-xs text-secondary hover:text-foreground disabled:opacity-30"
                        >
                          ↓
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => openEdit(member)}
                      className="min-h-[34px] rounded-[7px] border border-line-strong px-2.5 text-[12.5px] font-semibold text-foreground hover:border-brand hover:text-accent-text"
                    >
                      Edit
                    </button>

                    {canDelete && roleType !== 'Founder' && (
                      <button
                        type="button"
                        onClick={() => requestDelete(member)}
                        className="min-h-[34px] rounded-[7px] border border-rose-400/35 px-2.5 text-[12.5px] font-semibold text-rose-400 hover:bg-rose-500/10 [html[data-theme='light']_&]:text-rose-700"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Add / Edit Team Member Modal */}
      <TeamMemberModal
        key={editingId || (modalOpen ? 'new' : 'closed')}
        open={modalOpen}
        editing={Boolean(editingId)}
        form={form}
        setForm={setForm}
        busy={busy}
        uploadingPhoto={uploadingPhoto}
        onUploadPhoto={handleModalPhotoUpload}
        onSubmit={handleSave}
        onClose={closeModal}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel="Delete Member"
        tone="danger"
        busy={deleteBusy}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
