import { estimateReadingTime } from '../lib/markdown.js'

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

export const DEFAULT_AUTHOR = {
  name: 'Syed Ahmad Mohayyudin',
  role: 'Founder & Lead Developer',
  location: 'Multan, Pakistan',
  avatar: '/founder.webp',
  profilePath: '/about',
  linkedin: 'https://www.linkedin.com/in/syed-ahmad-mohayyudin/',
}

const rawPublishedPosts = [
  {
    slug: 'why-fast-mobile-websites-win-local-customers',
    status: 'published',
    featured: true,
    category: 'Web Development',
    publishedAt: '2026-12-18',
    updatedAt: '2026-12-27',
    title: 'Why Fast, Mobile-First Websites Convert Better for Local Businesses',
    seoTitle: 'Why Fast, Mobile-First Websites Convert Better for Local Businesses',
    seoDescription:
      'Learn how mobile load speed, clear layout hierarchy and simple inquiry paths help clinics, restaurants and service businesses turn mobile visitors into customers.',
    excerpt:
      'Most customers discover clinics, restaurants and service brands from their phones. Here is what actually matters when designing a fast, trustworthy website.',
    coverImage: '/portfolio/laila-shamsi-desktop.webp',
    coverSrcSet: '/portfolio/laila-shamsi-desktop-768.webp 768w, /portfolio/laila-shamsi-desktop.webp 1280w',
    coverAlt: 'Responsive e-commerce storefront designed for fast mobile browsing',
    author: DEFAULT_AUTHOR,
    relatedSlugs: [
      'clinic-and-restaurant-seo-checklist-pakistan',
      'practical-ai-automation-for-small-businesses',
    ],
    internalLinks: [
      { label: 'Website Development Services', to: '/services/website-development' },
      { label: 'E-Commerce Development', to: '/services/ecommerce-development' },
      { label: 'Explore Selected Work', to: '/work' },
    ],
    cta: {
      eyebrow: 'Website Development',
      heading: 'Need a fast, mobile-first website for your business?',
      description:
        'We design and build clean, responsive websites tailored around how your customers browse and inquire.',
      primaryLabel: 'Discuss Your Website',
      preset: {
        service: 'Website & Software Development',
        message: 'Read your article on fast mobile-first websites and would like to discuss building or upgrading our site.',
      },
    },
    content: `
## First impressions happen in seconds

When a prospective customer searches for a clinic, restaurant, real estate office or retail brand from their phone, they rarely wait for heavy scripts or oversized images to finish loading. On everyday mobile data connections, slow pages feel unreliable before a visitor even reads your headline.

A mobile-first build prioritizes what the visitor needs immediately: who you are, what problem you solve, where you operate and how to take the next step without pinching, zooming or scrolling past cluttered widgets.

### What slows down most small business websites

- Uncompressed photography uploaded directly from phones or cameras instead of responsive WebP formats.
- Bloated page-builder templates loading dozens of unused scripts, fonts and animations on every page.
- Oversized hero sections that push the main value proposition and call to action below the first screen.
- Missing image dimensions that cause buttons and text to jump while the page finishes loading.

## Make the next action effortless

Every business website should guide visitors toward one primary action without forcing them to hunt through nested menus. Depending on your business model, that might be a consultation form, an appointment request, a direct WhatsApp message or a streamlined product checkout.

Keeping forms short on mobile (name, email, required service and a brief project note) with comfortable touch targets reduces abandonment and encourages higher-quality inquiries.

## Build on maintainable architecture

Clean frontend and full-stack engineering keeps pages quick to load and straightforward to update as your services expand. Instead of patching fragile plugins every few months, a structured codebase with [custom website development](/services/website-development) and [technical SEO foundations](/services/technical-seo) stays dependable long after launch.

> Speed is not just a technical metric. For local and international customers alike, a responsive, calm website communicates professionalism before the first conversation starts.

### Practical checks before launching your next redesign

- Test every key page on narrow mobile viewports (320px to 430px) as well as laptops.
- Verify that every primary call to action is reachable with one thumb and never clips text.
- Confirm that contact forms validate clearly and never lose a visitor's message if a connection drops.
- Pair clean page structure with [local SEO fundamentals](/services/local-seo) so search engines and customers both understand what you offer.
`,
  },
  {
    slug: 'practical-ai-automation-for-small-businesses',
    status: 'published',
    featured: false,
    category: 'AI & Automation',
    publishedAt: '2026-12-12',
    updatedAt: '2026-12-27',
    title: 'Practical AI & Workflow Automation Without Overcomplicating Your Operations',
    seoTitle: 'Practical AI & Workflow Automation for Small Businesses',
    seoDescription:
      'A practical guide to connecting website forms, WhatsApp inquiries, calendars and CRMs with grounded AI assistants and workflow automation while keeping human control.',
    excerpt:
      'Automation works best when it solves repetitive daily bottlenecks such as lead routing, instant WhatsApp follow-ups and structured inquiry tracking.',
    coverImage: '/portfolio/grit-digital.webp',
    coverSrcSet: '/portfolio/grit-digital-768.webp 768w, /portfolio/grit-digital.webp 1200w',
    coverAlt: 'Modern digital agency interface showcasing structured lead capture and automation',
    author: DEFAULT_AUTHOR,
    relatedSlugs: [
      'why-fast-mobile-websites-win-local-customers',
      'clinic-and-restaurant-seo-checklist-pakistan',
    ],
    internalLinks: [
      { label: 'AI & Business Automation Hub', to: '/ai-automation' },
      { label: 'AI Chatbot Development', to: '/services/ai-chatbot-development' },
      { label: 'n8n Workflow Automation', to: '/services/n8n-automation' },
    ],
    cta: {
      eyebrow: 'AI & Automation',
      heading: 'Want to automate repetitive admin in your business?',
      description:
        'Start with one clear workflow bottleneck such as inquiry routing, WhatsApp replies or CRM syncing.',
      primaryLabel: 'Discuss Your Automation',
      preset: {
        service: 'AI & Business Automation',
        aiConsultation: true,
        message: 'Read your article on practical AI automation and would like to explore automating a workflow.',
      },
    },
    content: `
## Start with repetitive daily bottlenecks

Many business owners hesitate to adopt automation because online advice makes it sound like you need to replace every system at once. In practice, the highest-value automations are small, reliable workflows that eliminate repetitive manual copying and delayed replies.

Before choosing any tool, list the tasks your staff repeat every single day:

- Answering identical questions about working hours, location, services or booking availability.
- Manually copying leads from website forms or WhatsApp chats into spreadsheets or a CRM.
- Sending appointment confirmations, reminders or internal team notifications by hand.
- Compiling routine weekly inquiry or sales summaries from separate apps.

## Connect your existing tools cleanly

Effective [AI and business automation](/ai-automation) builds around tools your team already uses, such as your website forms, Gmail, Google Sheets, Google Calendar, WhatsApp Business and compatible CRMs. Using workflow engines like [n8n automation](/services/n8n-automation), deterministic steps handle data routing reliably while AI assists with grounded FAQ replies or structured lead tagging.

### Grounded responses vs open-ended chat

When deploying a [website or WhatsApp AI assistant](/services/ai-chatbot-development), strict boundaries matter. Grounding the assistant exclusively on your approved service descriptions, policies and FAQs prevents invented answers and keeps communication consistent with your brand.

## Keep humans in control of customer trust

Automation should support your team rather than replace genuine human judgment. Sensitive conversations such as custom pricing quotes, medical guidance, refund requests or complex project scoping should always hand off cleanly to a real person with full context attached.

> The best workflow is one your team barely notices: every inquiry lands in the right place, routine questions get accurate answers quickly, and your staff focus on closing and serving customers.

### How to plan your first automation safely

- Pick one single bottleneck with clear inputs and outputs instead of automating five processes at once.
- Define explicit escalation rules so uncertain inquiries alert your staff immediately.
- Log workflow runs so you can monitor reliability and refine edge cases over time.
`,
  },
  {
    slug: 'clinic-and-restaurant-seo-checklist-pakistan',
    status: 'published',
    featured: false,
    category: 'SEO',
    publishedAt: '2026-12-05',
    updatedAt: '2026-12-27',
    title: 'A Practical Local SEO Checklist for Clinics, Restaurants and Growing Brands',
    seoTitle: 'Practical Local SEO Checklist for Clinics, Restaurants & Local Brands',
    seoDescription:
      'Actionable local and technical SEO checklist covering consistent business info, dedicated service pages, Google Business Profile alignment and clean structured data.',
    excerpt:
      'Structured page headings, consistent hours, Google Business Profile alignment and clean technical metadata help nearby customers find your business.',
    coverImage: '/industries/healthcare.webp',
    coverSrcSet: null,
    coverAlt: 'Modern dental clinic treatment room representing local healthcare SEO',
    author: DEFAULT_AUTHOR,
    relatedSlugs: [
      'why-fast-mobile-websites-win-local-customers',
      'practical-ai-automation-for-small-businesses',
    ],
    internalLinks: [
      { label: 'Local SEO Services', to: '/services/local-seo' },
      { label: 'Technical SEO Services', to: '/services/technical-seo' },
      { label: 'Dental Clinics Industry Guide', to: '/industries/dental-clinics' },
      { label: 'Restaurants Industry Guide', to: '/industries/restaurants' },
    ],
    cta: {
      eyebrow: 'SEO & Visibility',
      heading: 'Want a cleaner technical and local SEO foundation?',
      description:
        'We structure service pages, metadata, schema and local signals around how real customers search.',
      primaryLabel: 'Request an SEO Review',
      preset: {
        service: 'SEO & Digital Marketing',
        message: 'Read your Local SEO checklist and would like to discuss improving our website search visibility.',
      },
    },
    content: `
## Keep business details consistent everywhere

Search engines cross-check your website copy, JSON-LD structured data and your Google Business Profile to verify who you are and where you operate. When your business name, city, phone number or opening hours differ across pages, both customers and crawlers encounter unnecessary friction.

Make sure your contact details, service area (for example, Multan, Pakistan and remote or regional coverage) and working hours match cleanly across your website footer, contact page and public business profiles.

## Give every core service its own clear page

Trying to rank a single generic homepage for ten unrelated services rarely works well. Dedicated, genuinely helpful pages for your core offerings help visitors land directly on what they searched for.

### Examples of clear site architecture

- A [dental clinic website](/industries/dental-clinics) can separate general checkups, orthodontics, cosmetic care and appointment booking cleanly.
- A [restaurant website](/industries/restaurants) benefits from crawlable HTML menus, clear location directions and direct ordering or reservation links rather than image-only PDF menus.
- Service agencies benefit from individual pages for [website development](/services/website-development), [local SEO](/services/local-seo) and [digital marketing](/services/digital-marketing).

## Technical foundations that support crawlability

Good copy works best when search crawlers can actually read your pages without barriers:

- One clear primary H1 per page with logical H2 and H3 subheadings.
- Unique page titles, meta descriptions and self-referencing canonical URLs.
- Accurate XML sitemap listing only published canonical URLs (excluding drafts and filter parameters).
- Valid structured data (\`Organization\`, \`Service\`, \`BreadcrumbList\` and \`Article\` where relevant) built strictly from verified business facts.

> Sustainable SEO avoids shortcuts, keyword stuffing and fake location pages. Clarity for real visitors is the strongest foundation for long-term search visibility.
`,
  },
]

export const blogPosts = rawPublishedPosts
  .filter((post) => post.status === 'published')
  .map((post) => ({
    ...post,
    readTime: post.readTime || estimateReadingTime(post.content),
  }))

export function getPublishedPostBySlug(slug) {
  return blogPosts.find((p) => p.slug === slug) || null
}

export function getRelatedPosts(post, limit = 2) {
  if (!post) return []
  const bySlug = (post.relatedSlugs || [])
    .map((s) => blogPosts.find((p) => p.slug === s && p.slug !== post.slug))
    .filter(Boolean)
  const fallback = blogPosts.filter(
    (p) => p.slug !== post.slug && !bySlug.some((item) => item.slug === p.slug),
  )
  return [...bySlug, ...fallback].slice(0, limit)
}
