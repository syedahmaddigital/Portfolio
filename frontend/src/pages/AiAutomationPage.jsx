import { useState } from 'react'
import { Link } from 'react-router-dom'
import AiHeroWorkflow from '../components/AiHeroWorkflow.jsx'
import Contact from '../components/Contact.jsx'
import Breadcrumbs from '../components/ui/Breadcrumbs.jsx'
import FaqAccordion from '../components/ui/FaqAccordion.jsx'
import SEO from '../components/ui/SEO.jsx'
import { brand } from '../data.js'

const AI_SERVICE_GROUPS = [
  {
    code: '01',
    group: 'Customer & Conversational AI',
    summary: 'Grounded assistants that answer real customer questions and capture structured briefs.',
    items: [
      {
        title: 'AI Customer Support Chatbots',
        description: 'Accurate first-line support grounded strictly in your approved FAQs with clean human handoff.',
        to: '/services/ai-chatbot-development',
      },
      {
        title: 'Website AI Assistants',
        description: 'Lightweight, brand-matched website assistants that guide visitors to the right service or quote.',
        to: '/services/ai-chatbot-development',
      },
      {
        title: 'WhatsApp Business Automation',
        description: 'Structured WhatsApp inquiry capture, instant acknowledgements and clean routing to staff.',
        to: '/services/ai-business-automation',
      },
      {
        title: 'AI Agents',
        description: 'Task-focused agents that classify inquiries, prepare structured drafts and trigger approved workflows.',
        to: '/services/ai-chatbot-development',
      },
    ],
  },
  {
    code: '02',
    group: 'Sales, Booking & Workflow Pipelines',
    summary: 'Reliable multi-step automations connecting leads, calendars and CRM records.',
    items: [
      {
        title: 'CRM Automation',
        description: 'Automatic lead logging, tagging, stage updates and follow-up reminders from web and chat forms.',
        to: '/services/n8n-automation',
      },
      {
        title: 'n8n Workflow Development',
        description: 'Transparent, self-owned n8n pipelines connecting APIs, webhooks, email and business apps.',
        to: '/services/n8n-automation',
      },
      {
        title: 'Lead Qualification',
        description: 'Structured intake flows that collect service needs, context and urgency before handoff.',
        to: '/services/ai-business-automation',
      },
      {
        title: 'Appointment Scheduling',
        description: 'Automated booking requests, calendar availability checks and reminder messages.',
        to: '/services/ai-business-automation',
      },
    ],
  },
  {
    code: '03',
    group: 'Operations, Knowledge & Reporting',
    summary: 'Internal automation systems that remove repetitive copy-paste administration.',
    items: [
      {
        title: 'Email Automation',
        description: 'Instant inquiry confirmations, internal routing alerts and structured follow-up sequences.',
        to: '/services/n8n-automation',
      },
      {
        title: 'Document Processing',
        description: 'Extracting structured fields from briefs, forms and business documents into your database.',
        to: '/services/ai-business-automation',
      },
      {
        title: 'Knowledge Base Assistants',
        description: 'Internal Q&A tools grounded in your SOPs, service guides and product documentation.',
        to: '/services/ai-chatbot-development',
      },
      {
        title: 'Automated Business Reports',
        description: 'Scheduled operational summaries compiled from forms, orders or sheets and sent to your inbox.',
        to: '/services/n8n-automation',
      },
    ],
  },
]

const INDUSTRY_USE_CASES = [
  {
    id: 'healthcare',
    label: 'Healthcare',
    headline: 'Keep front-desk teams focused on patients in the clinic.',
    summary:
      'Automate routine appointment inquiries, clinic timings and reminder follow-ups while keeping medical questions strictly in human hands.',
    points: [
      {
        title: 'Appointment requests',
        detail: 'Capture patient name, preferred doctor/treatment and time window cleanly via web or WhatsApp.',
      },
      {
        title: 'Frequently asked questions',
        detail: 'Share approved clinic hours, directions and preparation steps automatically.',
      },
      {
        title: 'Human staff handoff',
        detail: 'Escalate clinical questions or urgent scheduling changes immediately to reception staff.',
      },
      {
        title: 'Appointment reminders',
        detail: 'Send clear pre-visit confirmations and reminders to reduce missed bookings.',
      },
    ],
  },
  {
    id: 'restaurants',
    label: 'Restaurants',
    headline: 'Answer hungry diners faster during peak kitchen hours.',
    summary:
      'Connect your digital menu, table reservation requests and post-visit feedback into smooth automated touchpoints.',
    points: [
      {
        title: 'Menu inquiries',
        detail: 'Respond immediately with verified menu items, categories, branch timings and directions.',
      },
      {
        title: 'Order assistance',
        detail: 'Guide guests through direct order details and route confirmed requests to counter staff.',
      },
      {
        title: 'Table reservation requests',
        detail: 'Collect party size, preferred date and contact details and alert hosts for confirmation.',
      },
      {
        title: 'Customer feedback collection',
        detail: 'Trigger simple post-dining feedback prompts so managers catch issues early.',
      },
    ],
  },
  {
    id: 'real-estate',
    label: 'Real Estate',
    headline: 'Qualify property leads and alert agents without delay.',
    summary:
      'Turn scattered listing messages into structured buyer profiles, scheduled viewings and instant agent notifications.',
    points: [
      {
        title: 'Property inquiry management',
        detail: 'Capture inquiries across website listings and WhatsApp into one clean property pipeline.',
      },
      {
        title: 'Lead qualification',
        detail: 'Collect buyer intent (buy/rent), preferred area, size and timeline automatically.',
      },
      {
        title: 'Viewing requests',
        detail: 'Coordinate preferred site-visit dates and log viewing requests cleanly.',
      },
      {
        title: 'Agent notifications',
        detail: 'Send instant structured lead summaries to the assigned advisor for direct follow-up.',
      },
    ],
  },
  {
    id: 'ecommerce',
    label: 'E-Commerce',
    headline: 'Support shoppers faster without growing support overhead.',
    summary:
      'Automate order status checks, catalog questions and internal stock alerts while routing order edits to human staff.',
    points: [
      {
        title: 'Order tracking assistance',
        detail: 'Help customers check dispatch status using their order reference without waiting on email.',
      },
      {
        title: 'Product inquiries',
        detail: 'Answer sizing, fabric, delivery and return-policy questions from approved store data.',
      },
      {
        title: 'Customer support',
        detail: 'Log support requests cleanly and escalate exchanges or address edits to your fulfillment team.',
      },
      {
        title: 'Inventory notifications',
        detail: 'Alert your operations team automatically when key SKUs run low.',
      },
    ],
  },
  {
    id: 'education',
    label: 'Education',
    headline: 'Guide prospective students clearly from first question to enrollment.',
    summary:
      'Organize admission inquiries, course details and student support requests across busy intake periods.',
    points: [
      {
        title: 'Admission inquiries',
        detail: 'Capture applicant details, program interest and intake term into a structured admissions sheet.',
      },
      {
        title: 'Course information',
        detail: 'Share approved course outlines, schedules and eligibility requirements consistently.',
      },
      {
        title: 'Enrollment assistance',
        detail: 'Guide applicants through required documents and hand off verified submissions to counselors.',
      },
      {
        title: 'Student support',
        detail: 'Route routine administrative questions cleanly so faculty and staff stay focused on teaching.',
      },
    ],
  },
]

const INTEGRATIONS = [
  { name: 'OpenAI', role: 'Language models & structured text extraction' },
  { name: 'Gemini', role: 'Multimodal AI assistants & document understanding' },
  { name: 'n8n', role: 'Visual workflow orchestration & webhooks' },
  { name: 'WhatsApp Business Platform', role: 'Customer inquiry capture & alert routing' },
  { name: 'Google Sheets', role: 'Lightweight operational logs & reporting sync' },
  { name: 'Gmail', role: 'Automated inquiry confirmations & team alerts' },
  { name: 'Google Calendar', role: 'Availability checks & appointment scheduling' },
  { name: 'Shopify', role: 'Storefront webhooks, orders & support lookups' },
  { name: 'CRMs', role: 'Lead creation, tagging & pipeline stage updates' },
  { name: 'REST APIs', role: 'Custom endpoints connecting proprietary software' },
  { name: 'MongoDB', role: 'Structured application & workflow persistence' },
  { name: 'Supabase', role: 'Postgres databases, auth & real-time records' },
]

const RESPONSIBLE_PILLARS = [
  {
    no: '01',
    title: 'Human approval where necessary',
    detail:
      'Sensitive actions (pricing quotes, medical guidance, refunds or booking changes) pause for explicit human review rather than firing automatically.',
  },
  {
    no: '02',
    title: 'Privacy-aware data handling',
    detail:
      'Workflows pass only the minimum fields needed to complete each step, keeping customer records inside accounts you control.',
  },
  {
    no: '03',
    title: 'Access controls',
    detail:
      'Scoped API credentials, isolated environments and role-based permissions protect keys, webhooks and internal business records.',
  },
  {
    no: '04',
    title: 'Direct human handoff',
    detail:
      'Every assistant includes a clear, immediate path to speak with a real team member whenever a question falls outside approved boundaries.',
  },
  {
    no: '05',
    title: 'Monitoring & maintenance',
    detail:
      'Validation checks, retry rules and failure alerts ensure workflows do not break silently when third-party tools update.',
  },
]

const AI_FAQS = [
  {
    q: 'Do we need to replace our existing website or CRM to add automation?',
    a: 'No. We connect with the tools you already rely on (website forms, WhatsApp, Gmail, Google Sheets, calendars and CRMs) via clean APIs and webhooks.',
  },
  {
    q: 'How do you stop AI assistants from inventing wrong answers?',
    a: 'We ground responses strictly in your approved service details, policies and FAQs, and add explicit fallback rules that escalate unknown questions directly to your team.',
  },
  {
    q: 'Does automation replace our staff?',
    a: 'No. The goal is removing repetitive copy-paste admin, routine FAQ replies and manual routing so your team can spend more time on real customer conversations and decisions.',
  },
  {
    q: 'Can we start with a single focused workflow before automating more?',
    a: 'Yes. Starting with one clear daily bottleneck (such as lead capture to CRM or appointment routing) keeps scope clean and easy for your team to adopt.',
  },
  {
    q: 'Who owns the workflows and connected accounts?',
    a: 'Your business owns the configured workflows, prompts and connected third-party accounts. We provide clear documentation at handover.',
  },
  {
    q: 'How is an AI & automation project scoped?',
    a: 'Share the repetitive workflow you want to simplify. We review your tools, map the exact steps and provide a clear custom proposal before building.',
  },
]

function AccordionChevron({ open = false }) {
  return (
    <svg
      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180 text-accent-text' : 'text-secondary'}`}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  )
}

export default function AiAutomationPage() {
  const [activeUseCaseId, setActiveUseCaseId] = useState(INDUSTRY_USE_CASES[0].id)
  const [openServiceGroups, setOpenServiceGroups] = useState({ '01': true })
  const [openPillars, setOpenPillars] = useState({ '01': true })
  const [consultPreset, setConsultPreset] = useState({
    service: 'AI & Business Automation',
    message: 'Interested in AI & Business Automation to simplify our daily workflows.',
  })

  const toggleServiceGroup = (code) => {
    setOpenServiceGroups((prev) => ({ ...prev, [code]: !prev[code] }))
  }

  const togglePillar = (no) => {
    setOpenPillars((prev) => ({ ...prev, [no]: !prev[no] }))
  }

  const activeUseCase =
    INDUSTRY_USE_CASES.find((u) => u.id === activeUseCaseId) || INDUSTRY_USE_CASES[0]

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const startIndustryConsult = (industryLabel) => {
    setConsultPreset({
      service: 'AI & Business Automation',
      businessType: industryLabel,
      message: `Interested in AI & Business Automation for ${industryLabel} workflows.`,
      _ts: Date.now(),
    })
    scrollToSection('ai-consultation')
  }

  const canonicalUrl = `${brand.website}/ai-automation`
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'AI & Business Automation',
      serviceType: 'AI Assistants & Workflow Automation',
      description:
        'Connect your existing tools with grounded AI assistants and automated n8n workflows to simplify customer support, lead management and business operations.',
      url: canonicalUrl,
      provider: {
        '@type': 'ProfessionalService',
        name: brand.name,
        url: brand.website,
      },
      areaServed: ['Pakistan', 'Worldwide'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${brand.website}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: `${brand.website}/services` },
        { '@type': 'ListItem', position: 3, name: 'AI & Automation', item: canonicalUrl },
      ],
    },
  ]

  return (
    <>
      <SEO
        title="AI & Business Automation Services"
        path="/ai-automation"
        description="Automate repetitive work and give your team time to grow. Grounded AI assistants, WhatsApp automation, n8n workflows and CRM integrations by Syed Ahmad Digital."
        jsonLd={schemas}
      />

      {/* SECTION 1: HERO WITH CUSTOM ANIMATED WORKFLOW DIAGRAM */}
      <section
        aria-labelledby="ai-hero-heading"
        className="relative border-b border-line bg-canvas px-4 pt-[80px] pb-12 sm:px-6 sm:pt-[98px] sm:pb-16 md:pt-[110px] md:pb-20 lg:px-8"
      >
        <div className="mx-auto w-full max-w-7xl">
          <Breadcrumbs
            items={[
              { label: 'Home', to: '/' },
              { label: 'Services', to: '/services' },
              { label: 'AI & Automation' },
            ]}
          />

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)] lg:gap-12">
            {/* Left Copy */}
            <div className="min-w-0">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-accent-text sm:text-[12.5px]">
                AI &amp; Business Automation
              </p>

              <h1
                id="ai-hero-heading"
                className="mt-3 font-display text-[clamp(1.95rem,3.3vw,3.15rem)] font-extrabold leading-[1.1] tracking-[-0.032em] text-foreground [text-wrap:balance] sm:mt-4"
              >
                Automate repetitive work.{' '}
                <span className="text-accent-text">Give your team time to grow.</span>
              </h1>

              <p className="mt-4 max-w-lg text-[15px] leading-[1.64] text-secondary sm:mt-5 sm:text-[17px]">
                We connect your existing tools with helpful AI assistants and simple automated workflows to handle everyday inquiries, lead tracking and bookings.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('ai-consultation')}
                  className="group inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] bg-brand px-4 py-2.5 text-[14px] font-semibold text-navy transition-colors duration-200 hover:bg-[#47DEF2] sm:min-h-[48px] sm:flex-none sm:gap-2 sm:px-6 sm:py-3 sm:text-[14.5px]"
                >
                  <span>Discuss Your Automation</span>
                  <span
                    className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  >
                    ↗
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('ai-solutions')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-[10px] border border-line-strong bg-transparent px-4 py-2.5 text-[14px] font-medium text-foreground transition-colors duration-200 hover:border-foreground hover:bg-surface sm:min-h-[48px] sm:flex-none sm:px-6 sm:py-3 sm:text-[14.5px]"
                >
                  Explore Solutions
                </button>
              </div>
            </div>

            {/* Right Custom Animated Workflow Visual */}
            <AiHeroWorkflow />
          </div>
        </div>
      </section>

      {/* SECTION 2: AI SERVICES (12 Capabilities in 3 Editorial Chapters) */}
      <section
        id="ai-solutions"
        aria-labelledby="ai-services-heading"
        className="relative bg-[#0C1526] px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-28 [html[data-theme='light']_&]:bg-offwhite"
      >
        <div className="mx-auto w-full max-w-7xl space-y-14">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-3">
              <p className="text-[12.5px] font-medium uppercase tracking-[0.14em] text-accent-text">
                AI Services
              </p>
              <h2
                id="ai-services-heading"
                className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground"
              >
                Focused AI systems built for real workflows.
              </h2>
            </div>
            <Link
              to="/services?category=ai-automation"
              className="text-sm font-semibold text-accent-text transition-colors hover:text-foreground"
            >
              Browse full services directory →
            </Link>
          </div>

          <div className="divide-y divide-line">
            {AI_SERVICE_GROUPS.map((group) => {
              const isOpen = Boolean(openServiceGroups[group.code])
              return (
                <div
                  key={group.code}
                  className="grid grid-cols-1 gap-4 py-5 first:pt-1 last:pb-2 md:gap-8 md:py-10 lg:grid-cols-12 lg:gap-12"
                >
                  <div className="space-y-2 lg:col-span-4">
                    {/* Mobile Accordion Trigger (< md) */}
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`ai-group-panel-${group.code}`}
                      onClick={() => toggleServiceGroup(group.code)}
                      className="flex min-h-[52px] w-full items-center justify-between gap-4 py-1 text-left md:hidden"
                    >
                      <div className="min-w-0">
                        <span className="block text-[11.5px] font-semibold tabular-nums uppercase tracking-[0.14em] text-accent-text">
                          {group.code} · {group.items.length} Capabilities
                        </span>
                        <span className="mt-0.5 block font-display text-[19px] font-bold leading-snug tracking-[-0.025em] text-foreground">
                          {group.group}
                        </span>
                      </div>
                      <span className="grid h-9 w-9 shrink-0 place-content-center rounded-[8px] border border-line bg-surface">
                        <AccordionChevron open={isOpen} />
                      </span>
                    </button>

                    <div className={isOpen ? 'block' : 'hidden md:block'}>
                      <p className="hidden text-xs font-semibold tabular-nums uppercase tracking-[0.14em] text-accent-text md:block">
                        {group.code}
                      </p>
                      <h3 className="sr-only md:not-sr-only md:mt-2 md:font-display md:text-2xl md:font-bold md:tracking-[-0.025em] md:text-foreground">
                        {group.group}
                      </h3>
                      <p className="text-[14px] leading-[1.6] text-secondary md:mt-2 md:text-[14.5px] md:leading-[1.65]">
                        {group.summary}
                      </p>
                    </div>
                  </div>

                  <div
                    id={`ai-group-panel-${group.code}`}
                    className={`grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-2 sm:gap-x-10 sm:divide-y-0 lg:col-span-8 ${
                      isOpen ? 'grid' : 'hidden md:grid'
                    }`}
                  >
                    {group.items.map((item, idx) => (
                      <div
                        key={item.title}
                        className={`flex flex-col justify-between py-4 sm:py-5 ${
                          idx >= 2 ? 'sm:border-t sm:border-line' : ''
                        }`}
                      >
                        <div>
                          <h4 className="font-display text-[16.5px] font-bold tracking-[-0.015em] text-foreground sm:text-[17px]">
                            <Link
                              to={item.to}
                              className="transition-colors hover:text-accent-text"
                            >
                              {item.title}
                            </Link>
                          </h4>
                          <p className="mt-1 text-[14px] leading-[1.58] text-secondary sm:mt-1.5 sm:leading-[1.6]">
                            {item.description}
                          </p>
                        </div>
                        <Link
                          to={item.to}
                          className="mt-2.5 inline-flex w-fit items-center gap-1 text-[13px] font-medium text-accent-text transition-colors hover:text-foreground sm:mt-3"
                        >
                          <span>Learn more →</span>
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE BUSINESS USE CASES */}
      <section
        id="ai-use-cases"
        aria-labelledby="ai-use-cases-heading"
        className="relative border-t border-line bg-canvas px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-28 [html[data-theme='light']_&]:bg-white"
      >
        <div className="mx-auto w-full max-w-7xl space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-[12.5px] font-medium uppercase tracking-[0.14em] text-accent-text">
              Business Use Cases
            </p>
            <h2
              id="ai-use-cases-heading"
              className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground"
            >
              Practical automation across industries.
            </h2>
            <p className="text-[16px] leading-[1.65] text-secondary">
              Select an industry to inspect how AI assistants and automated workflows support everyday operations.
            </p>
          </div>

          {/* Selectable Industry Tabs */}
          <div
            role="tablist"
            aria-label="Industry automation use cases"
            className="flex flex-wrap gap-2 border-b border-line pb-5"
          >
            {INDUSTRY_USE_CASES.map((item) => {
              const isSelected = item.id === activeUseCase.id
              return (
                <button
                  key={item.id}
                  id={`usecase-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`usecase-panel-${item.id}`}
                  onClick={() => setActiveUseCaseId(item.id)}
                  className={`min-h-[42px] rounded-[9px] px-4 py-2 text-[14px] font-medium transition-colors duration-200 ${
                    isSelected
                      ? 'bg-brand font-semibold text-navy'
                      : 'border border-line text-secondary hover:border-line-strong hover:bg-surface hover:text-foreground'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          {/* Active Industry Panel */}
          <div
            key={activeUseCase.id}
            id={`usecase-panel-${activeUseCase.id}`}
            role="tabpanel"
            aria-labelledby={`usecase-tab-${activeUseCase.id}`}
            className="hero-fade grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14"
          >
            <div className="space-y-5 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-text">
                {activeUseCase.label} Workflows
              </p>
              <h3 className="font-display text-[clamp(1.5rem,2.4vw,2.15rem)] font-bold leading-[1.14] tracking-[-0.025em] text-foreground">
                {activeUseCase.headline}
              </h3>
              <p className="text-[15.5px] leading-[1.68] text-secondary">
                {activeUseCase.summary}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => startIndustryConsult(activeUseCase.label)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-brand px-5 text-sm font-semibold text-navy transition-colors hover:bg-[#47DEF2]"
                >
                  <span>Discuss {activeUseCase.label} Automation ↗</span>
                </button>
              </div>
            </div>

            <ol className="divide-y divide-line border-y border-line lg:col-span-7">
              {activeUseCase.points.map((pt, idx) => (
                <li key={pt.title} className="flex items-baseline gap-4 py-5">
                  <span className="text-xs font-semibold tabular-nums text-accent-text">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h4 className="font-display text-[17.5px] font-bold tracking-[-0.015em] text-foreground">
                      {pt.title}
                    </h4>
                    <p className="mt-1 text-[14.5px] leading-[1.6] text-secondary">{pt.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* SECTION 4: INTEGRATION ECOSYSTEM */}
      <section
        id="ai-integrations"
        aria-labelledby="ai-integrations-heading"
        className="relative border-t border-line bg-[#0C1526] px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-28 [html[data-theme='light']_&]:bg-offwhite"
      >
        <div className="mx-auto w-full max-w-7xl space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-[12.5px] font-medium uppercase tracking-[0.14em] text-accent-text">
              Integration Ecosystem
            </p>
            <h2
              id="ai-integrations-heading"
              className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground"
            >
              Built to connect with the tools you already use.
            </h2>
            <p className="text-[16px] leading-[1.65] text-secondary">
              We integrate via standard APIs, webhooks and automation platforms so your data stays organized inside accounts you control.
            </p>
          </div>

          <ul className="grid grid-cols-2 gap-x-4 border-t border-line sm:gap-x-6 lg:grid-cols-4">
            {INTEGRATIONS.map((tool) => (
              <li
                key={tool.name}
                className="border-b border-line py-3.5 sm:py-5 sm:pr-4"
              >
                <p className="font-display text-[15px] font-bold tracking-[-0.015em] text-foreground sm:text-[16.5px]">
                  {tool.name}
                </p>
                <p className="mt-1 text-[13px] leading-snug text-secondary sm:text-[13.5px]">{tool.role}</p>
              </li>
            ))}
          </ul>

          <p className="text-[12.5px] leading-relaxed text-secondary">
            Listed platforms represent technical integration compatibility through official APIs and standard webhooks. Syed Ahmad Digital is an independent agency and does not claim official partnerships or certifications with third-party vendors.
          </p>
        </div>
      </section>

      {/* SECTION 5: RESPONSIBLE AUTOMATION */}
      <section
        id="ai-responsible"
        aria-labelledby="ai-responsible-heading"
        className="relative border-t border-line bg-canvas px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-28 [html[data-theme='light']_&]:bg-white"
      >
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-4 lg:sticky lg:top-28 lg:col-span-5">
            <p className="text-[12.5px] font-medium uppercase tracking-[0.14em] text-accent-text">
              Responsible Automation
            </p>
            <h2
              id="ai-responsible-heading"
              className="font-display text-[clamp(1.9rem,3.4vw,3rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground"
            >
              Automation with clear boundaries and human oversight.
            </h2>
            <p className="text-[15.5px] leading-[1.68] text-secondary">
              Reliable business automation is not about handing full control to an unchecked bot. Every workflow we build puts guardrails, privacy and human accountability first.
            </p>
          </div>

          <ol className="divide-y divide-line border-y border-line lg:col-span-7">
            {RESPONSIBLE_PILLARS.map((pillar) => {
              const isOpen = Boolean(openPillars[pillar.no])
              return (
                <li key={pillar.no} className="py-3.5 md:py-6">
                  {/* Mobile Accordion Button (< md) */}
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`pillar-panel-${pillar.no}`}
                    onClick={() => togglePillar(pillar.no)}
                    className="flex min-h-[46px] w-full items-center justify-between gap-4 text-left md:hidden"
                  >
                    <span className="flex items-baseline gap-3.5">
                      <span className="text-xs font-semibold tabular-nums text-accent-text">
                        {pillar.no}
                      </span>
                      <span className="font-display text-[16.5px] font-bold tracking-[-0.015em] text-foreground">
                        {pillar.title}
                      </span>
                    </span>
                    <AccordionChevron open={isOpen} />
                  </button>

                  <div
                    id={`pillar-panel-${pillar.no}`}
                    className={`items-baseline gap-5 md:flex ${isOpen ? 'mt-2 flex' : 'hidden md:flex'}`}
                  >
                    <span className="hidden text-xs font-semibold tabular-nums text-accent-text md:inline">
                      {pillar.no}
                    </span>
                    <div className="min-w-0 pl-7 md:pl-0">
                      <h3 className="sr-only md:not-sr-only md:font-display md:text-[18px] md:font-bold md:tracking-[-0.015em] md:text-foreground">
                        {pillar.title}
                      </h3>
                      <p className="text-[14px] leading-[1.6] text-secondary md:mt-1.5 md:text-[14.5px] md:leading-[1.65]">
                        {pillar.detail}
                      </p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* SECTION 6A: AI FAQS */}
      <FaqAccordion
        items={AI_FAQS}
        id="ai-faq"
        tone="alt"
        eyebrow="AI & Automation FAQ"
        heading="Straight answers before you automate."
        description="Practical details on compatibility, guardrails, ownership and getting started."
      />

      {/* SECTION 6B: PRESELECTED AI CONSULTATION FORM (Embedded: H2 heading, no Contact breadcrumb) */}
      <Contact
        embedded
        sectionId="ai-consultation"
        eyebrow="AI Consultation"
        heading="Discuss your automation."
        description="Tell us which repetitive task or customer flow is slowing your team down. AI & Business Automation is already preselected below."
        inquiryPreset={consultPreset}
      />
    </>
  )
}
