import { connectDatabase, disconnectDatabase } from './config/db.js'
import Project from './models/Project.js'

const projects = [
  {
    slug: 'laila-shamsi',
    volume: 'VOL. 01',
    badge: 'Live Project',
    category: 'Websites',
    clientName: 'Laila Shamsi',
    country: 'Pakistan',
    coverImage: '/portfolio/laila-shamsi-desktop.webp',
    gallery: ['/portfolio/laila-shamsi-desktop.webp', '/portfolio/laila-shamsi.webp'],
    result: 'Live MERN e-commerce store with mobile-first catalog & checkout',
    featured: true,
    isClientWork: true,
    spineTitle: 'Laila Shamsi',
    title: "UMI'Z WORLD (Laila Shamsi)",
    industry: 'MERN Stack E-Commerce',
    year: '2026',
    hue: 192,
    goal: 'Build a refined, fast MERN stack e-commerce store for Pakistani Eastern wear, showcasing unstitched suits, luxury pret and formal collections.',
    workSummary: 'Developed full-stack with MongoDB, Express, React and Node.js, combining luxury storefront presentation and seamless customer checkout.',
    ourWork: [
      { area: 'MERN Architecture', detail: 'Full-stack MongoDB, Express, React and Node.js storefront and API' },
      { area: 'Catalog & Collections', detail: 'Clean browsing across unstitched, luxury pret and formal wear' },
      { area: 'Responsive Storefront', detail: 'Fast mobile-first product pages crafted for effortless ordering' },
    ],
    deliverables: [
      'Full-stack MERN e-commerce web application',
      'Product catalog management for seasonal collections',
      'Mobile-responsive luxury shopping experience',
      'Live production deployment at lailashamsi.com',
    ],
    tags: ['MERN Stack', 'E-Commerce', 'React', 'Node.js', 'MongoDB'],
    servicePreset: 'E-Commerce Development',
    businessPreset: 'Retail & E-Commerce',
    live: 'https://www.lailashamsi.com/',
  },
  {
    slug: 'grit-digital',
    volume: 'VOL. 02',
    badge: 'Live Project',
    category: 'Websites',
    clientName: 'Grit Digital',
    country: 'International',
    coverImage: '/portfolio/grit-digital.webp',
    gallery: ['/portfolio/grit-digital.webp'],
    result: 'Conversion-focused AI & digital agency site with clear lead flow',
    featured: true,
    isClientWork: true,
    spineTitle: 'Grit Digital',
    title: 'Grit Digital',
    industry: 'Digital & AI Agency Website',
    year: '2026',
    hue: 34,
    goal: 'Create a bold, high-converting agency website for Grit Digital showcasing AI automation, voice agents, chatbots and web development.',
    workSummary: 'Built a modern agency experience with clear service positioning, responsive layouts and streamlined lead capture.',
    ourWork: [
      { area: 'Agency Web Design', detail: 'High-impact modern layout tailored for AI and digital services' },
      { area: 'Service Presentation', detail: 'Clear breakdown of AI agents, automation and web solutions' },
      { area: 'Performance & UX', detail: 'Fast-loading responsive pages built for desktop and mobile' },
    ],
    deliverables: [
      'Complete responsive agency website',
      'Structured AI automation and digital service sections',
      'Lead-focused consultation and contact flow',
    ],
    tags: ['Agency Website', 'Web Development', 'Modern UI', 'Responsive'],
    servicePreset: 'Website & Software Development',
    businessPreset: 'Small / Medium Business',
    live: '',
  },
  {
    slug: 'pulse-social',
    volume: 'VOL. 03',
    badge: 'Live Project',
    category: 'Full Stack Applications',
    clientName: 'Pulse Social',
    country: 'Global Web App',
    coverImage: '/portfolio/pulse-social.webp',
    gallery: ['/portfolio/pulse-social.webp', '/portfolio/pulse-social-mobile.webp'],
    result: 'Interactive full-stack social web app deployed live on Vercel',
    featured: true,
    isClientWork: false,
    projectType: 'Internal Product',
    spineTitle: 'Pulse Social',
    title: 'Pulse Social',
    industry: 'Full-Stack Social Web App',
    year: '2026',
    hue: 270,
    goal: 'Build an interactive full-stack social media web application where users can connect, share posts and engage with feeds smoothly.',
    workSummary: 'Engineered a sleek social web platform with user feeds, interactive post actions and mobile-ready UI deployed on Vercel.',
    ourWork: [
      { area: 'Social Feed & Posts', detail: 'Interactive post creation, feed browsing and user engagement' },
      { area: 'Modern App UI', detail: 'Clean dark-modern interface built for smooth daily interaction' },
      { area: 'Cloud Deployment', detail: 'Production web app live and accessible on any device' },
    ],
    deliverables: [
      'Interactive social media web application',
      'User profiles, posts and engagement features',
      'Responsive layout for desktop and mobile browsers',
      'Live cloud deployment on Vercel',
    ],
    tags: ['Social Media App', 'Web App', 'Full-Stack', 'Vercel'],
    servicePreset: 'Website & Software Development',
    businessPreset: 'Other',
    live: 'https://code-alpha-social-media-app-psi.vercel.app/',
  },
].map((p, i) => ({ ...p, order: i }))

const connected = await connectDatabase()
if (!connected) {
  console.error('Cannot seed projects: MongoDB connection failed.')
  process.exit(1)
}

await Project.deleteMany({})
await Project.insertMany(projects)
console.log(`Seeded ${projects.length} projects`)
await disconnectDatabase()
