// Build-time static prerender for technical SEO.
//
// Runs automatically after `vite build`:
//   1. Injects semantic, crawlable initial HTML into dist/index.html (/) so crawlers
//      reading raw HTML immediately see H1, services, work and navigation links.
//   2. Writes a dedicated static index.html for every real public route and legacy alias
//      with unique <title>, meta description, self-referencing canonical, OG/Twitter tags,
//      focused JSON-LD (@graph: WebSite, Organization, WebPage, BreadcrumbList, plus
//      Service, Article or Person where applicable), and crawlable semantic HTML.
//   3. Enforces `noindex, nofollow` on draft legal pages and excludes them (and alias/filter
//      URLs) from both dist/sitemap.xml and public/sitemap.xml.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { brand, projects, services, studioShowcaseItems } from '../src/data.js'
import { serviceDetailPages } from '../src/data/serviceDetails.js'
import { industryDetailPages } from '../src/data/industriesCatalog.js'
import { blogPosts } from '../src/data/blogPosts.js'
import { legalPages } from '../src/data/legalPages.js'

const SITE = brand.website // https://syedahmad.site
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(rootDir, 'dist')
const publicDir = path.join(rootDir, 'public')

const esc = (s = '') =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const NAV_LINKS = [
  ['/', 'Home'],
  ['/services', 'Services'],
  ['/work', 'Work'],
  ['/industries', 'Industries'],
  ['/ai-automation', 'AI & Automation'],
  ['/about', 'About'],
  ['/team', 'Our Team'],
  ['/blog', 'Blog'],
  ['/contact', 'Contact'],
]

const routes = [
  {
    path: '/services',
    title: 'Services | Web Development, Design, SEO & AI Automation | Syed Ahmad Digital',
    description:
      'Explore Syed Ahmad Digital services: website development, custom software, e-commerce, UI/UX design, local & technical SEO, digital marketing and AI automation in Multan, Pakistan.',
    h1: 'Digital services for modern businesses.',
    intro:
      'From custom website development and software engineering to graphic design, SEO and practical AI automation, explore services from Syed Ahmad Digital in Multan, Pakistan.',
    priority: '0.9',
    changefreq: 'monthly',
  },
  {
    path: '/ai-automation',
    title: 'AI & Business Automation Services | Syed Ahmad Digital',
    description:
      'Automate repetitive work and give your team time to grow. Grounded AI assistants, WhatsApp automation, n8n workflows and CRM integrations by Syed Ahmad Digital.',
    h1: 'Automate repetitive work. Give your team time to grow.',
    intro:
      'AI assistants, WhatsApp Business automation, n8n workflows and CRM integrations connecting your existing tools with clear human oversight.',
    priority: '0.9',
    changefreq: 'monthly',
    schemaType: 'Service',
    serviceType: 'AI & Business Automation',
  },
  {
    path: '/work',
    title: 'Our Work & Portfolio | Websites by Syed Ahmad | Syed Ahmad Digital',
    description:
      'See websites and digital products built by Syed Ahmad Digital, including UMI’Z WORLD (Laila Shamsi), Grit Digital and Pulse Social: real projects with live results.',
    h1: 'Explore our work.',
    intro:
      'Websites, e-commerce storefronts and full-stack digital products engineered by Syed Ahmad Digital for clients in Pakistan and worldwide.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/industries',
    title: 'Industries We Serve | Clinics, Restaurants, Real Estate & More | Syed Ahmad Digital',
    description:
      'Digital solutions for every industry. Explore 24 business sectors Syed Ahmad Digital can support across websites, custom software, design, SEO and AI automation.',
    h1: 'Digital solutions for every industry.',
    intro:
      'Tailored website development, software systems, local SEO and workflow automation for dental clinics, restaurants, real estate agencies, retail brands and more.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/about',
    title: 'About Syed Ahmad | Founder-Led Digital Agency in Multan | Syed Ahmad Digital',
    description:
      'Meet Syed Ahmad Digital, a founder-led digital agency based in Multan, Pakistan delivering websites, custom software, design, SEO and AI automation. Founded by Syed Ahmad Mohayyudin.',
    h1: 'Meet Syed Ahmad Digital.',
    intro:
      'Syed Ahmad Digital is a founder-led digital agency based in Multan, Pakistan. Founder & Lead Developer Syed Ahmad Mohayyudin delivers websites, custom software, graphic design, SEO and AI automation.',
    priority: '0.8',
    changefreq: 'monthly',
    schemaType: 'Person',
  },
  {
    path: '/team',
    title: 'Our Team | The People Behind Syed Ahmad Digital',
    description:
      'The people behind Syed Ahmad Digital. Founder-led development by Syed Ahmad Mohayyudin with transparent project-based specialist collaboration.',
    h1: 'The people behind our work.',
    intro:
      'Founder-led engineering by Syed Ahmad Mohayyudin in Multan, Pakistan, paired with vetted project-based specialists whenever a scope requires them.',
    priority: '0.7',
    changefreq: 'monthly',
    schemaType: 'Person',
  },
  {
    path: '/blog',
    title: 'Blog & Insights | Web, SEO and AI Guides | Syed Ahmad Digital',
    description:
      'Practical guides on fast web development, AI workflow automation and local SEO from Syed Ahmad Digital.',
    h1: 'Insights & Blog.',
    intro:
      'Practical articles on fast websites, local SEO and business workflow automation from Syed Ahmad Digital.',
    priority: '0.7',
    changefreq: 'weekly',
  },
  {
    path: '/contact',
    title: 'Contact Syed Ahmad Digital | Tell Us About Your Project',
    description:
      'Tell us about your website, custom software, design, SEO or AI automation project. Connect with Syed Ahmad Digital in Multan, Pakistan via form, WhatsApp or email.',
    h1: 'Tell us about your project.',
    intro:
      'Share your website development, software, graphic design, SEO or AI automation goals with Syed Ahmad Digital in Multan, Pakistan.',
    priority: '0.9',
    changefreq: 'monthly',
  },
]

for (const page of serviceDetailPages) {
  routes.push({
    path: `/services/${page.slug}`,
    title: `${page.seoTitle} | Syed Ahmad Digital`,
    description: page.seoDescription,
    h1: page.h1 || page.seoTitle,
    intro: page.heroDescription || page.seoDescription,
    parent: ['/services', 'Services'],
    priority: '0.8',
    changefreq: 'monthly',
    schemaType: 'Service',
    serviceType: page.serviceType,
  })
}

for (const project of [...projects, ...studioShowcaseItems]) {
  const slug = project.slug || project._id
  routes.push({
    path: `/work/${slug}`,
    title: `${project.title} | Portfolio | Syed Ahmad Digital`,
    description: project.shortDescription || project.workSummary || project.goal,
    h1: project.title,
    intro: project.workSummary || project.shortDescription || project.goal,
    parent: ['/work', 'Work'],
    priority: project.isClientWork === false ? '0.5' : '0.7',
    changefreq: 'monthly',
  })
}

for (const ind of industryDetailPages) {
  routes.push({
    path: `/industries/${ind.slug}`,
    title: `${ind.seoTitle} | Syed Ahmad Digital`,
    description: ind.seoDescription,
    h1: ind.h1 || ind.seoTitle,
    intro: ind.heroDescription || ind.seoDescription,
    parent: ['/industries', 'Industries'],
    priority: '0.7',
    changefreq: 'monthly',
  })
}

for (const post of blogPosts) {
  routes.push({
    path: `/blog/${post.slug}`,
    title: `${post.seoTitle || post.title} | Syed Ahmad Digital`,
    description: post.seoDescription || post.excerpt,
    h1: post.title,
    intro: post.excerpt,
    parent: ['/blog', 'Blog'],
    priority: '0.6',
    changefreq: 'monthly',
    ogType: 'article',
    ogImage: post.coverImage ? `${SITE}${post.coverImage}` : undefined,
    schemaType: 'Article',
    articleSection: post.category,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt || post.publishedAt,
  })
}

for (const doc of Object.values(legalPages)) {
  routes.push({
    path: `/${doc.slug}`,
    title: `${doc.title} | Syed Ahmad Digital`,
    description: doc.summary,
    h1: doc.title,
    intro: doc.summary,
    priority: '0.3',
    changefreq: 'yearly',
    noIndex: Boolean(doc.isDraft),
  })
}

// Alias/legacy slugs: prerendered for direct refresh without SPA catch-all,
// canonicalized to their primary URL and excluded from sitemap.xml.
const aliasRoutes = []
for (const page of serviceDetailPages) {
  for (const alias of page.aliases || []) {
    aliasRoutes.push({
      path: `/services/${alias}`,
      canonicalPath: `/services/${page.slug}`,
      title: `${page.seoTitle} | Syed Ahmad Digital`,
      description: page.seoDescription,
      h1: page.h1 || page.seoTitle,
      intro: page.heroDescription || page.seoDescription,
      parent: ['/services', 'Services'],
    })
  }
}
for (const ind of industryDetailPages) {
  for (const alias of ind.aliases || []) {
    aliasRoutes.push({
      path: `/industries/${alias}`,
      canonicalPath: `/industries/${ind.slug}`,
      title: `${ind.seoTitle} | Syed Ahmad Digital`,
      description: ind.seoDescription,
      h1: ind.h1 || ind.seoTitle,
      intro: ind.heroDescription || ind.seoDescription,
      parent: ['/industries', 'Industries'],
    })
  }
}
for (const project of projects) {
  const slug = project.slug || project._id
  for (const legacy of project.legacySlugs || []) {
    if (legacy === slug) continue
    aliasRoutes.push({
      path: `/work/${legacy}`,
      canonicalPath: `/work/${slug}`,
      title: `${project.title} | Portfolio | Syed Ahmad Digital`,
      description: project.shortDescription || project.workSummary || project.goal,
      h1: project.title,
      intro: project.workSummary || project.shortDescription || project.goal,
      parent: ['/work', 'Work'],
    })
  }
}

const SAME_AS = [
  'https://www.linkedin.com/in/syed-ahmad-mohayyudin',
  'https://github.com/syedahmaddigital',
  'https://github.com/samagenticai',
  'https://www.instagram.com/syedahmadmohayyudin/',
  'https://www.fiverr.com/syedahmadmoh937',
]

function jsonLdFor(route) {
  const url = `${SITE}${route.canonicalPath || route.path}`
  const crumbs = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
  ]
  if (route.parent) {
    crumbs.push({
      '@type': 'ListItem',
      position: 2,
      name: route.parent[1],
      item: `${SITE}${route.parent[0]}`,
    })
  }
  crumbs.push({
    '@type': 'ListItem',
    position: crumbs.length + 1,
    name: route.h1,
    item: url,
  })

  const graph = [
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: `${SITE}/`,
      name: 'Syed Ahmad Digital',
      publisher: { '@id': `${SITE}/#organization` },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Syed Ahmad Digital',
      url: `${SITE}/`,
      logo: `${SITE}/logo-512.png`,
      email: brand.email,
      telephone: '+92-323-6177455',
      founder: { '@id': `${SITE}/#person` },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Multan',
        addressRegion: 'Punjab',
        addressCountry: 'PK',
      },
      sameAs: SAME_AS,
    },
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: route.title,
      description: route.description,
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${SITE}/#organization` },
      inLanguage: 'en',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs,
    },
  ]

  if (route.schemaType === 'Person' || route.schemaType === 'Article') {
    graph.push({
      '@type': 'Person',
      '@id': `${SITE}/#person`,
      name: 'Syed Ahmad Mohayyudin',
      jobTitle: 'Founder & Lead Developer',
      url: `${SITE}/about`,
      worksFor: { '@id': `${SITE}/#organization` },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Multan',
        addressRegion: 'Punjab',
        addressCountry: 'PK',
      },
      sameAs: SAME_AS,
    })
  }

  if (route.schemaType === 'Service') {
    graph.push({
      '@type': 'Service',
      name: route.h1,
      serviceType: route.serviceType || route.h1,
      description: route.description,
      url,
      provider: { '@id': `${SITE}/#organization` },
      areaServed: ['Multan', 'Pakistan', 'Worldwide'],
    })
  }

  if (route.schemaType === 'Article') {
    graph.push({
      '@type': 'Article',
      headline: route.h1,
      description: route.description,
      url,
      ...(route.ogImage ? { image: route.ogImage } : {}),
      ...(route.articleSection ? { articleSection: route.articleSection } : {}),
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      ...(route.publishedAt ? { datePublished: route.publishedAt } : {}),
      ...(route.updatedAt ? { dateModified: route.updatedAt } : {}),
      author: { '@id': `${SITE}/#person` },
      publisher: { '@id': `${SITE}/#organization` },
    })
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
}

function homepageStaticContent() {
  const nav = NAV_LINKS.map(
    ([href, label]) => `<li><a href="${href}" style="color:#E8EDF5">${esc(label)}</a></li>`,
  ).join('')
  const serviceLinks = services
    .map((s) => `<li><a href="/services/${s.slug}" style="color:#22D3EE">${esc(s.title)}</a>: ${esc(s.description)}</li>`)
    .join('')
  const projectLinks = projects
    .filter((p) => p.featured !== false)
    .slice(0, 3)
    .map((p) => `<li><a href="/work/${p.slug || p._id}" style="color:#22D3EE">${esc(p.title)}</a> (${esc(p.category)}): ${esc(p.shortDescription)}</li>`)
    .join('')

  return `<div style="background:#080F1C;color:#E8EDF5;min-height:100vh;font-family:Inter,system-ui,sans-serif;padding:24px">
<header><a href="/" style="color:#fff;font-weight:800;text-decoration:none">Syed Ahmad Digital</a>
<nav aria-label="Primary navigation"><ul style="display:flex;flex-wrap:wrap;gap:16px;list-style:none;padding:0">${nav}</ul></nav></header>
<main>
<section><h1>Digital experiences. Smarter automation. Real business growth.</h1>
<p>Syed Ahmad Digital is a founder-led agency in Multan, Pakistan offering website development, custom software development, AI automation, SEO services and graphic design for businesses locally and worldwide.</p>
<p><a href="/contact" style="color:#22D3EE">Start a Project</a> | <a href="/work" style="color:#E8EDF5">Explore Our Work</a></p></section>
<section><h2>Selected Work</h2><ul>${projectLinks}</ul></section>
<section><h2>Services in Multan, Pakistan &amp; Worldwide</h2><ul>${serviceLinks}</ul></section>
</main>
<footer><p>Syed Ahmad Digital, Multan, Pakistan. Email: ${esc(brand.email)} | WhatsApp: ${esc(brand.whatsappNumber)}</p></footer></div>`
}

function staticContent(route) {
  const nav = NAV_LINKS.map(
    ([href, label]) => `<li><a href="${href}" style="color:#E8EDF5">${esc(label)}</a></li>`,
  ).join('')
  const crumb = route.parent
    ? `<p><a href="/">Home</a> / <a href="${route.parent[0]}">${esc(route.parent[1])}</a> / ${esc(route.h1)}</p>`
    : `<p><a href="/">Home</a> / ${esc(route.h1)}</p>`
  return `<div style="background:#080F1C;color:#E8EDF5;min-height:100vh;font-family:Inter,system-ui,sans-serif;padding:24px">
<header><a href="/" style="color:#fff;font-weight:800;text-decoration:none">Syed Ahmad Digital</a>
<nav aria-label="Primary navigation"><ul style="display:flex;flex-wrap:wrap;gap:16px;list-style:none;padding:0">${nav}</ul></nav></header>
<main>${crumb}<h1>${esc(route.h1)}</h1><p>${esc(route.intro)}</p>
<p>Syed Ahmad Digital is a founder-led website development, software development, graphic design, SEO services and AI automation agency based in Multan, Pakistan. <a href="/contact" style="color:#22D3EE">Tell us about your project</a>.</p></main>
<footer><nav aria-label="Footer navigation"><ul style="display:flex;flex-wrap:wrap;gap:16px;list-style:none;padding:0">${nav}</ul></nav>
<p>Syed Ahmad Digital | syedahmad.site</p></footer></div>`
}

function renderRoute(template, route) {
  const url = `${SITE}${route.canonicalPath || route.path}`
  let html = template

  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(route.title)}</title>`)
  html = html.replace(
    /<meta name="description"[^>]*>/,
    `<meta name="description" content="${esc(route.description)}" />`,
  )
  html = html.replace(
    /<meta name="robots"[^>]*>/,
    `<meta name="robots" content="${route.noIndex ? 'noindex, nofollow' : 'index, follow'}" />`,
  )
  html = html.replace(
    /<link rel="canonical"[^>]*>/,
    `<link rel="canonical" href="${url}" />`,
  )
  if (route.ogType) {
    html = html.replace(
      /<meta property="og:type"[^>]*>/,
      `<meta property="og:type" content="${esc(route.ogType)}" />`,
    )
  }
  html = html.replace(
    /<meta property="og:url"[^>]*>/,
    `<meta property="og:url" content="${url}" />`,
  )
  html = html.replace(
    /<meta property="og:title"[^>]*>/,
    `<meta property="og:title" content="${esc(route.title)}" />`,
  )
  html = html.replace(
    /<meta property="og:description"[^>]*>/,
    `<meta property="og:description" content="${esc(route.description)}" />`,
  )
  html = html.replace(
    /<meta name="twitter:url"[^>]*>/,
    `<meta name="twitter:url" content="${url}" />`,
  )
  html = html.replace(
    /<meta name="twitter:title"[^>]*>/,
    `<meta name="twitter:title" content="${esc(route.title)}" />`,
  )
  html = html.replace(
    /<meta name="twitter:description"[^>]*>/,
    `<meta name="twitter:description" content="${esc(route.description)}" />`,
  )
  if (route.ogImage) {
    html = html.replace(
      /<meta property="og:image"[^>]*>/,
      `<meta property="og:image" content="${esc(route.ogImage)}" />`,
    )
    html = html.replace(
      /<meta name="twitter:image"[^>]*>/,
      `<meta name="twitter:image" content="${esc(route.ogImage)}" />`,
    )
  }

  // Replace homepage JSON-LD block cleanly with focused route-specific JSON-LD
  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${jsonLdFor(route)}</script>`,
  )

  // Keep crawlable semantic fallback inside <noscript> so JS-enabled visitors never see a flash
  // of raw unstyled text on refresh while no-JS crawlers still get full semantic HTML.
  html = html.replace(
    '</body>',
    `<noscript>${staticContent(route)}</noscript>\n</body>`,
  )

  return html
}

const rawTemplate = await readFile(path.join(distDir, 'index.html'), 'utf8')

// Admin SPA shell routes: written as static noindex entry files so direct URL
// navigation and browser refresh always return HTTP 200 on Vercel (even with cleanUrls: true),
// while staying strictly excluded from sitemap.xml and search indexing.
const adminShellRoutes = [
  { path: '/admin', title: 'Admin Dashboard | Syed Ahmad Digital' },
  { path: '/admin/homepage', title: 'Admin — Homepage | Syed Ahmad Digital' },
  { path: '/admin/inquiries', title: 'Admin — Inquiries | Syed Ahmad Digital' },
  { path: '/admin/projects', title: 'Admin — Projects | Syed Ahmad Digital' },
  { path: '/admin/services', title: 'Admin — Services | Syed Ahmad Digital' },
  { path: '/admin/team', title: 'Admin — Team Members | Syed Ahmad Digital' },
  { path: '/admin/blogs', title: 'Admin — Blogs & SEO | Syed Ahmad Digital' },
  { path: '/admin/media', title: 'Admin — Media Library | Syed Ahmad Digital' },
  { path: '/admin/settings', title: 'Admin — Website Settings | Syed Ahmad Digital' },
  { path: '/admin/security', title: 'Admin — Security | Syed Ahmad Digital' },
]

function renderAdminShell(template, adminRoute) {
  let html = template
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(adminRoute.title)}</title>`)
  html = html.replace(
    /<meta name="robots"[^>]*>/,
    '<meta name="robots" content="noindex, nofollow" />',
  )
  html = html.replace(/<link rel="canonical"[^>]*>/, '')
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  return html
}

for (const adminRoute of adminShellRoutes) {
  const dir = path.join(distDir, adminRoute.path)
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, 'index.html'), renderAdminShell(rawTemplate, adminRoute))
}

// 1. Prerender inner routes and legacy aliases from the clean template
for (const route of [...routes, ...aliasRoutes]) {
  const dir = path.join(distDir, route.path)
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, 'index.html'), renderRoute(rawTemplate, route))
}

// 2. Inject crawlable <noscript> fallback HTML into homepage dist/index.html without visual flash
const homeHtml = rawTemplate.replace(
  '</body>',
  `<noscript>${homepageStaticContent()}</noscript>\n</body>`,
)
await writeFile(path.join(distDir, 'index.html'), homeHtml)

// 3. Generate sitemap.xml from published indexable canonical routes only
const today = new Date().toISOString().slice(0, 10)
const sitemapEntries = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  ...routes.filter((r) => !r.noIndex),
]
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (r) =>
      `  <url><loc>${SITE}${r.path === '/' ? '/' : r.path}</loc><lastmod>${today}</lastmod><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`,
  )
  .join('\n')}
</urlset>
`
await writeFile(path.join(distDir, 'sitemap.xml'), sitemap)
await writeFile(path.join(publicDir, 'sitemap.xml'), sitemap)

console.log(
  `Prerendered homepage + ${routes.length} routes + ${aliasRoutes.length} alias routes + sitemap.xml (${sitemapEntries.length} indexable URLs)`,
)
