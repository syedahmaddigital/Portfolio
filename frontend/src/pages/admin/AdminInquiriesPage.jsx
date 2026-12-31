import { useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { deleteAdminInquiry, updateAdminInquiryStatus } from '../../api.js'
import { brand } from '../../data.js'
import { adminInputCls, formatAdminDate, statusBadgeClass } from './adminUtils.js'

const STATUS_OPTIONS = ['all', 'new', 'replied', 'converted', 'archived']

export default function AdminInquiriesPage() {
  const { token, overview, refreshData, notify } = useOutletContext()
  const [searchParams, setSearchParams] = useSearchParams()
  const statusFilter = STATUS_OPTIONS.includes(searchParams.get('status'))
    ? searchParams.get('status')
    : 'all'
  const queryId = searchParams.get('id') || ''

  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(queryId)

  const filtered = useMemo(() => {
    const list = overview?.messages || []
    const q = search.trim().toLowerCase()
    return list.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q)
      )
    })
  }, [overview, statusFilter, search])

  const activeId = selectedId || queryId
  const selected = filtered.find((m) => m.id === activeId) || filtered[0] || null

  const setFilter = (nextStatus) => {
    if (nextStatus === 'all') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ status: nextStatus }, { replace: true })
    }
  }

  const handleStatus = async (id, nextStatus) => {
    try {
      await updateAdminInquiryStatus(token, id, nextStatus)
      await refreshData()
      notify(
        'ok',
        nextStatus === 'converted' ? 'Marked as Converted Client.' : `Inquiry marked as ${nextStatus}.`,
      )
    } catch (err) {
      notify('error', err.message || 'Could not update inquiry status.')
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteAdminInquiry(token, id)
      if (selectedId === id) setSelectedId('')
      await refreshData()
      notify('ok', 'Inquiry deleted from MongoDB.')
    } catch (err) {
      notify('error', err.message || 'Could not delete inquiry.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, service or message..."
          aria-label="Search inquiries"
          className={`${adminInputCls} sm:max-w-sm`}
        />

        <div className="flex flex-wrap gap-1.5">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`min-h-[38px] rounded-[8px] px-3 text-[13px] font-medium capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-brand font-semibold text-navy'
                  : 'border border-line bg-surface text-secondary hover:text-foreground'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {!filtered.length ? (
        <div className="rounded-[14px] border border-line bg-surface p-8 text-center text-[14.5px] text-secondary">
          No matching inquiries found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-surface lg:col-span-5">
            {filtered.map((item) => {
              const active = selected?.id === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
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

          {selected && (
            <div className="space-y-5 rounded-[14px] border border-line bg-surface p-5 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-foreground">
                    {selected.name}
                  </h2>
                  <p className="mt-0.5 text-[13.5px] text-secondary">
                    {selected.email}
                    {selected.phone ? ` · ${selected.phone}` : ''}
                  </p>
                  <p className="mt-1 text-[12px] text-secondary">
                    Received: {formatAdminDate(selected.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selected.status !== 'converted' && (
                    <button
                      type="button"
                      onClick={() => handleStatus(selected.id, 'converted')}
                      className="min-h-[36px] rounded-[8px] bg-emerald-500 px-3 text-[12.5px] font-semibold text-navy"
                    >
                      Mark Converted
                    </button>
                  )}
                  {selected.status !== 'replied' && (
                    <button
                      type="button"
                      onClick={() => handleStatus(selected.id, 'replied')}
                      className="min-h-[36px] rounded-[8px] bg-brand px-3 text-[12.5px] font-semibold text-navy"
                    >
                      Mark Replied
                    </button>
                  )}
                  {selected.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => handleStatus(selected.id, 'archived')}
                      className="min-h-[36px] rounded-[8px] border border-line-strong px-3 text-[12.5px] font-medium text-foreground"
                    >
                      Archive
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(selected.id)}
                    className="min-h-[36px] rounded-[8px] border border-rose-400/40 px-3 text-[12.5px] font-medium text-rose-400 [html[data-theme='light']_&]:text-rose-700"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 text-[13.5px] sm:grid-cols-2">
                <div>
                  <dt className="text-secondary">Service</dt>
                  <dd className="font-medium text-foreground">{selected.service || '—'}</dd>
                </div>
                <div>
                  <dt className="text-secondary">Company</dt>
                  <dd className="font-medium text-foreground">{selected.company || '—'}</dd>
                </div>
                <div>
                  <dt className="text-secondary">Industry</dt>
                  <dd className="font-medium text-foreground">{selected.industry || '—'}</dd>
                </div>
                <div>
                  <dt className="text-secondary">Budget</dt>
                  <dd className="font-medium text-foreground">{selected.budget || '—'}</dd>
                </div>
              </dl>

              <div className="rounded-[10px] border border-line bg-canvas p-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-secondary">
                  Project Details
                </p>
                <p className="mt-2 whitespace-pre-wrap text-[14.5px] leading-relaxed text-foreground">
                  {selected.message}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.service || 'Your Project Inquiry'} — ${brand.name}`)}`}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-[9px] bg-brand px-4 text-[13.5px] font-semibold text-navy"
                >
                  Reply via Email ↗
                </a>
                {selected.phone && (
                  <a
                    href={`https://wa.me/${selected.phone.replace(/[^0-9]/g, '')}`}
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
  )
}
