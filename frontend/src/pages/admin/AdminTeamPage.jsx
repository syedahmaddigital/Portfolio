import { useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  createAdminTeamMember,
  deleteAdminTeamMember,
  updateAdminTeamMember,
  uploadAdminImage,
} from '../../api.js'
import { adminInputCls, readFileAsDataUrl } from './adminUtils.js'

const EMPTY_FORM = {
  fullName: '',
  designation: '',
  bio: '',
  expertise: '',
  photo: '',
  linkedin: '',
  github: '',
  published: true,
}

export default function AdminTeamPage() {
  const { token, overview, refreshData, notify, setUploadedAssets } = useOutletContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const [editorOpen, setEditorOpen] = useState(() => searchParams.get('new') === '1')
  const [editingId, setEditingId] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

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

  const openEdit = (member) => {
    setEditingId(member.id)
    setForm({
      fullName: member.fullName || '',
      designation: member.designation || '',
      bio: member.bio || '',
      expertise: (member.expertise || []).join(', '),
      photo: member.photo || '',
      linkedin: member.linkedin || '',
      github: member.github || '',
      published: member.published !== false,
    })
    setEditorOpen(true)
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !token) return
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Please choose an image smaller than 5 MB.')
      return
    }
    setUploadingPhoto(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const res = await uploadAdminImage(token, { file: dataUrl, folder: 'syed-ahmad-digital/team' })
      setForm((prev) => ({ ...prev, photo: res.media.url }))
      setUploadedAssets((prev) => [res.media, ...prev])
      notify('ok', 'Portrait photo uploaded.')
    } catch (err) {
      notify('error', err.message || 'Image upload failed.')
    } finally {
      setUploadingPhoto(false)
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
      if (editingId) {
        const res = await updateAdminTeamMember(token, editingId, form)
        notify('ok', `Updated "${res.teamMember.fullName}".`)
      } else {
        const res = await createAdminTeamMember(token, form)
        notify('ok', `Added "${res.teamMember.fullName}" to team.`)
      }
      closeEditor()
      await refreshData()
    } catch (err) {
      notify('error', err.message || 'Could not save team member.')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (member) => {
    try {
      await deleteAdminTeamMember(token, member.id)
      await refreshData()
      notify('ok', `Removed "${member.fullName}".`)
    } catch (err) {
      notify('error', err.message || 'Could not delete team member.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-secondary">
          Manage verified agency team members.
        </p>
        <button
          type="button"
          onClick={() => (editorOpen && !editingId ? closeEditor() : openCreate())}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-brand px-4 text-[13.5px] font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
        >
          <span>{editorOpen ? 'Close Form' : '+ Add Team Member'}</span>
        </button>
      </div>

      {editorOpen && (
        <form onSubmit={handleSave} className="space-y-4 rounded-[14px] border border-line bg-surface p-5 sm:p-6">
          <h2 className="font-display text-[18px] font-bold text-foreground">
            {editingId ? 'Edit Team Member' : 'Add Team Member'}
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
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                placeholder="Full name"
                className={adminInputCls}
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
                value={form.designation}
                onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
                placeholder="e.g. UI/UX Designer"
                className={adminInputCls}
              />
            </div>

            <div>
              <span className="mb-1 block text-[13px] font-medium text-foreground">
                Portrait Photo
              </span>
              <div className="flex items-center gap-3 rounded-[10px] border border-line-strong bg-canvas p-2.5">
                {form.photo ? (
                  <img
                    src={form.photo}
                    alt="Portrait preview"
                    className="h-12 w-12 shrink-0 rounded-[8px] border border-line object-cover object-top"
                  />
                ) : (
                  <div className="grid h-12 w-12 shrink-0 place-content-center rounded-[8px] border border-dashed border-line-strong bg-surface text-[11px] text-secondary">
                    Photo
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-[36px] cursor-pointer items-center justify-center rounded-[8px] bg-brand px-3 text-[12.5px] font-semibold text-navy hover:bg-[#47DEF2]">
                    <span>{uploadingPhoto ? 'Uploading...' : form.photo ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                  {form.photo && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, photo: '' }))}
                      className="h-[36px] rounded-[8px] border border-line px-2.5 text-[12px] font-medium text-rose-400 hover:bg-rose-500/10"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="team-expertise" className="mb-1 block text-[13px] font-medium text-foreground">
                Expertise (comma-separated)
              </label>
              <input
                id="team-expertise"
                type="text"
                value={form.expertise}
                onChange={(e) => setForm((f) => ({ ...f, expertise: e.target.value }))}
                placeholder="Figma, Brand Identity, Web UI"
                className={adminInputCls}
              />
            </div>

            <div>
              <label htmlFor="team-linkedin" className="mb-1 block text-[13px] font-medium text-foreground">
                LinkedIn URL (Optional)
              </label>
              <input
                id="team-linkedin"
                type="url"
                value={form.linkedin}
                onChange={(e) => setForm((f) => ({ ...f, linkedin: e.target.value }))}
                placeholder="https://linkedin.com/in/..."
                className={adminInputCls}
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px] font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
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
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Short professional introduction..."
              className="w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 py-2.5 text-[14.5px] text-foreground outline-none focus:border-brand"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy disabled:opacity-55"
            >
              {busy ? 'Saving...' : editingId ? 'Save Changes' : 'Add Member'}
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
                onClick={() => openEdit(member)}
                className="text-accent-text hover:underline"
              >
                Edit
              </button>
              {!member.isFounder && (
                <button
                  type="button"
                  onClick={() => handleDelete(member)}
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
  )
}
