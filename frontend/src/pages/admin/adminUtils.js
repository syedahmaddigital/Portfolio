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

export const PROJECT_TYPES = ['Client Work', 'Internal Product', 'Concept']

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
  'h-[44px] w-full rounded-[10px] border border-line-strong bg-canvas px-3.5 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-secondary/70 focus:border-brand focus:shadow-[0_0_0_3px_rgba(34,211,238,0.16)]'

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

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read the selected image file.'))
    reader.readAsDataURL(file)
  })
}
