export const ADMIN_TOKEN_KEY = 'sa-admin-token'

export const PROJECT_CATEGORIES = [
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

export const PROJECT_TYPES = ['Client', 'Internal', 'Concept']

export const TEAM_MEMBER_TYPES = ['Founder', 'Co-Founder', 'Employee', 'Specialist', 'Intern']

export const TEAM_DEPARTMENTS = [
  'Leadership',
  'Engineering',
  'AI & Automation',
  'Design & Brand',
  'Marketing & SEO',
  'Operations',
]

export const SERVICE_ICON_OPTIONS = [
  { id: 'globe', label: 'Web' },
  { id: 'code', label: 'Code' },
  { id: 'layers', label: 'Systems' },
  { id: 'shopping', label: 'Store' },
  { id: 'sparkles', label: 'AI' },
  { id: 'cpu', label: 'Automation' },
  { id: 'palette', label: 'Design' },
  { id: 'search', label: 'SEO' },
  { id: 'megaphone', label: 'Marketing' },
  { id: 'wrench', label: 'Support' },
  { id: 'database', label: 'Data' },
  { id: 'rocket', label: 'Growth' },
]

export const BLOG_CATEGORIES = [
  'Web Development',
  'AI & Automation',
  'Business Software',
  'E-Commerce',
  'SEO',
  'Digital Marketing',
  'UI/UX Design',
  'Business Growth',
]

export const adminInputCls =
  'h-[40px] w-full rounded-[8px] border border-line-strong bg-canvas px-3 text-[14px] text-foreground outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-secondary/65 hover:border-line-strong focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.14)]'

export function formatRelativeTime(iso) {
  if (!iso) return '—'
  try {
    const ts = new Date(iso).getTime()
    if (Number.isNaN(ts)) return '—'
    const diffSec = Math.floor((Date.now() - ts) / 1000)
    if (diffSec < 45) return 'Just now'
    const diffMin = Math.floor(diffSec / 60)
    if (diffMin < 60) return `${diffMin}m ago`
    const diffHr = Math.floor(diffMin / 60)
    if (diffHr < 24) return `${diffHr}h ago`
    const diffDay = Math.floor(diffHr / 24)
    if (diffDay < 7) return `${diffDay}d ago`
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  } catch {
    return '—'
  }
}

export function formatAdminDate(iso) {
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

export function activityDotClass(category) {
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

export function statusBadgeClass(status) {
  switch (status) {
    case 'won':
    case 'converted':
      return 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300 [html[data-theme="light"]_&]:text-emerald-800'
    case 'contacted':
    case 'replied':
      return 'border-sky-400/40 bg-sky-500/12 text-sky-300 [html[data-theme="light"]_&]:text-sky-800'
    case 'proposal_sent':
      return 'border-indigo-400/40 bg-indigo-500/12 text-indigo-300 [html[data-theme="light"]_&]:text-indigo-800'
    case 'negotiation':
      return 'border-orange-400/40 bg-orange-500/12 text-orange-300 [html[data-theme="light"]_&]:text-orange-800'
    case 'lost':
    case 'spam':
      return 'border-rose-400/40 bg-rose-500/12 text-rose-300 [html[data-theme="light"]_&]:text-rose-800'
    case 'archived':
      return 'border-line bg-canvas text-secondary'
    default:
      return 'border-amber-400/45 bg-amber-500/12 text-amber-300 [html[data-theme="light"]_&]:text-amber-800'
  }
}

export function statusLabel(status) {
  switch (status) {
    case 'new':
      return 'New'
    case 'contacted':
    case 'replied':
      return 'Contacted'
    case 'proposal_sent':
      return 'Proposal Sent'
    case 'negotiation':
      return 'Negotiation'
    case 'won':
    case 'converted':
      return 'Won'
    case 'lost':
      return 'Lost'
    case 'spam':
      return 'Spam'
    case 'archived':
      return 'Archived'
    default:
      return 'New'
  }
}

/* Calibrated from existing website content so new cards always match editorial layout proportions */
export const WORD_LIMITS = {
  projectShort: 20,      // Existing: 13–14 words
  projectFull: 60,       // Existing: 21–27 words
  projectChallenge: 45,  // Existing: 22–30 words
  projectSolution: 45,   // Existing: 26–30 words
  projectResult: 30,     // Existing: 10–15 words
  serviceDesc: 18,       // Existing: 7–13 words
  categorySummary: 25,   // Existing: 13–17 words
  serviceH1: 14,         // Existing: 7–10 words
  serviceHero: 35,       // Existing: 21–29 words
  serviceOverview: 65,   // Existing: 39–49 words
  teamBio: 40,           // Existing: 26 words
  blogExcerpt: 30,       // Existing: 19–22 words
  blogContent: 2000,
  heroDesc: 30,          // Existing: 20 words
  aboutDesc: 48,         // Existing: 34 words
  maintenanceMsg: 40,
  crmReminder: 20,
  crmNote: 100,
}

export function countWords(text) {
  const cleaned = String(text || '').trim()
  if (!cleaned) return 0
  return cleaned.split(/\s+/).length
}

export function limitWords(value, maxWords) {
  const str = String(value ?? '')
  if (!maxWords || maxWords <= 0) return str
  const matches = str.match(/\S+/g)
  if (!matches || matches.length <= maxWords) return str

  // Preserve original whitespace up to the end of the maxWords-th word
  let seen = 0
  let cutIndex = str.length
  const tokenRe = /\S+/g
  let m
  while ((m = tokenRe.exec(str)) !== null) {
    seen += 1
    if (seen === maxWords) {
      cutIndex = m.index + m[0].length
      break
    }
  }
  return str.slice(0, cutIndex)
}

export function wordCountTone(count, maxWords) {
  if (count >= maxWords) return 'text-rose-400 font-semibold'
  if (count >= Math.floor(maxWords * 0.85)) return 'text-amber-400'
  return 'text-secondary'
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.readAsDataURL(file)
  })
}

/* Optimizes large mobile camera photos in-browser (max 1400px, JPEG/WebP) for fast reliable uploads */
export async function prepareImageForUpload(file, maxDimension = 1400) {
  if (!file) throw new Error('No image selected.')
  const rawUrl = await readFileAsDataUrl(file)
  if (typeof window === 'undefined' || typeof Image === 'undefined') return rawUrl
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return rawUrl

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode image.'))
      el.src = rawUrl
    })

    const { naturalWidth: w, naturalHeight: h } = img
    if (!w || !h) return rawUrl

    // Keep small files untouched if already well under limit and dimensions
    if (w <= maxDimension && h <= maxDimension && file.size <= 1.5 * 1024 * 1024) {
      return rawUrl
    }

    const scale = Math.min(1, maxDimension / Math.max(w, h))
    const targetW = Math.max(1, Math.round(w * scale))
    const targetH = Math.max(1, Math.round(h * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return rawUrl
    ctx.drawImage(img, 0, 0, targetW, targetH)

    const outType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
    const optimized = canvas.toDataURL(outType, 0.86)
    return optimized.startsWith('data:image/') ? optimized : rawUrl
  } catch {
    return rawUrl
  }
}
