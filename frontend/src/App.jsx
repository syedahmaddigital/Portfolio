import { Suspense, lazy, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { fetchProjects, fetchPublicBlogs, fetchPublicServices, fetchSiteConfig, fetchTeamMembers } from './api.js'
import BackToTop from './components/BackToTop.jsx'
import Footer from './components/Footer.jsx'
import Navbar from './components/Navbar.jsx'
import { projects as fallbackProjects } from './data.js'
import { serviceCategories as fallbackServiceCategories } from './data/servicesCatalog.js'
import { publishedTeamMembers as fallbackTeam } from './data/team.js'
import { initScroll, pauseScroll, resumeScroll } from './lib/scroll.js'
import HomePage from './pages/HomePage.jsx'

// Route-based code splitting so homepage downloads only what it renders
const ServicesPage = lazy(() =>
  import('./pages/ServicesPages.jsx').then((m) => ({ default: m.ServicesPage })),
)
const ServiceDetailPage = lazy(() =>
  import('./pages/ServicesPages.jsx').then((m) => ({ default: m.ServiceDetailPage })),
)
const WorkPage = lazy(() =>
  import('./pages/WorkPages.jsx').then((m) => ({ default: m.WorkPage })),
)
const ProjectDetailPage = lazy(() =>
  import('./pages/WorkPages.jsx').then((m) => ({ default: m.ProjectDetailPage })),
)
const AiAutomationPage = lazy(() => import('./pages/AiAutomationPage.jsx'))
const IndustriesPage = lazy(() =>
  import('./pages/IndustriesPages.jsx').then((m) => ({ default: m.IndustriesPage })),
)
const IndustryDetailPage = lazy(() =>
  import('./pages/IndustriesPages.jsx').then((m) => ({ default: m.IndustryDetailPage })),
)
const AboutPage = lazy(() =>
  import('./pages/CompanyPages.jsx').then((m) => ({ default: m.AboutPage })),
)
const TeamPage = lazy(() =>
  import('./pages/CompanyPages.jsx').then((m) => ({ default: m.TeamPage })),
)
const ContactPage = lazy(() =>
  import('./pages/CompanyPages.jsx').then((m) => ({ default: m.ContactPage })),
)
const BlogPage = lazy(() =>
  import('./pages/BlogPages.jsx').then((m) => ({ default: m.BlogPage })),
)
const BlogPostPage = lazy(() =>
  import('./pages/BlogPages.jsx').then((m) => ({ default: m.BlogPostPage })),
)
const LegalPage = lazy(() =>
  import('./pages/LegalAndNotFoundPages.jsx').then((m) => ({ default: m.LegalPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/LegalAndNotFoundPages.jsx').then((m) => ({ default: m.NotFoundPage })),
)
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'))
const AcceptInvitationPage = lazy(() => import('./pages/admin/AcceptInvitationPage.jsx'))
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage.jsx'))
const AdminHomepagePage = lazy(() => import('./pages/admin/AdminHomepagePage.jsx'))
const AdminInquiriesPage = lazy(() => import('./pages/admin/AdminInquiriesPage.jsx'))
const AdminProjectsPage = lazy(() => import('./pages/admin/AdminProjectsPage.jsx'))
const AdminServicesPage = lazy(() => import('./pages/admin/AdminServicesPage.jsx'))
const AdminTeamPage = lazy(() => import('./pages/admin/AdminTeamPage.jsx'))
const AdminBlogsPage = lazy(() => import('./pages/admin/AdminBlogsPage.jsx'))
const AdminMediaPage = lazy(() => import('./pages/admin/AdminMediaPage.jsx'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage.jsx'))
const AdminSecurityPage = lazy(() => import('./pages/admin/AdminSecurityPage.jsx'))

const SITE_CONFIG_CACHE_KEY = 'sa-site-config-cache'

function readCachedSiteConfig() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(SITE_CONFIG_CACHE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCachedSiteConfig(cfg) {
  if (typeof window === 'undefined' || !cfg) return
  try {
    window.localStorage.setItem(SITE_CONFIG_CACHE_KEY, JSON.stringify(cfg))
  } catch {
    // ignore storage quota errors
  }
}

// Prefetch site config immediately at module load (before React mounts) so Maintenance Mode
// is known right away instead of popping up mid-scroll after the homepage renders.
let initialSiteConfigConsumed = false
const initialSiteConfigPromise =
  typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')
    ? Promise.race([
        fetchSiteConfig(),
        new Promise((resolve) => window.setTimeout(() => resolve(null), 2500)),
      ])
    : Promise.resolve(null)

function RouteFallback() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="min-h-[65vh] bg-canvas px-5 pt-[124px] pb-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto w-full max-w-7xl space-y-4">
        <div className="h-4 w-32 rounded bg-surface" />
        <div className="h-11 w-2/3 max-w-xl rounded bg-surface" />
        <div className="h-5 w-1/2 max-w-md rounded bg-surface" />
      </div>
    </div>
  )
}

export default function App() {
  const [projects, setProjects] = useState(fallbackProjects)
  const [serviceCategoriesLive, setServiceCategoriesLive] = useState(fallbackServiceCategories)
  const [teamMembers, setTeamMembers] = useState(fallbackTeam)
  const [siteConfig, setSiteConfig] = useState(() => readCachedSiteConfig())
  const [siteConfigChecked, setSiteConfigChecked] = useState(() => {
    if (typeof window === 'undefined') return true
    if (window.location.pathname.startsWith('/admin')) return true
    // If cache already knows maintenanceMode is ON, render the maintenance screen immediately at 0ms
    const cached = readCachedSiteConfig()
    return Boolean(cached?.settings?.maintenanceMode)
  })
  const [liveBlogs, setLiveBlogs] = useState([])
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [inquiryPreset, setInquiryPreset] = useState(null)
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark'
    return window.localStorage.getItem('sa-theme') || 'dark'
  })

  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('sa-theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

  useEffect(() => initScroll(), [])

  // Reset scroll position to top cleanly on every route navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  const isAdminRoute = pathname.startsWith('/admin')

  // Always keep siteConfig state in sync with admin saves (even while currently on /admin/*)
  useEffect(() => {
    const onSiteConfigSync = (e) => {
      const nextCfg = e?.detail || readCachedSiteConfig()
      if (nextCfg) {
        setSiteConfig(nextCfg)
        setSiteConfigChecked(true)
      }
    }
    const onStorageSync = (e) => {
      if (e.key === SITE_CONFIG_CACHE_KEY || e.key === 'sa-site-config-sync') {
        const nextCfg = readCachedSiteConfig()
        if (nextCfg) {
          setSiteConfig(nextCfg)
          setSiteConfigChecked(true)
        }
      }
    }
    window.addEventListener('sa-site-config-sync', onSiteConfigSync)
    window.addEventListener('storage', onStorageSync)
    return () => {
      window.removeEventListener('sa-site-config-sync', onSiteConfigSync)
      window.removeEventListener('storage', onStorageSync)
    }
  }, [])

  // Sync live published projects & team on load, navigation, tab focus, and admin updates
  useEffect(() => {
    if (isAdminRoute) return undefined
    let alive = true

    const syncLiveProjects = () => {
      fetchProjects(fallbackProjects).then((list) => {
        if (!alive || !Array.isArray(list) || !list.length) return
        setProjects(list)
      })
    }

    const syncLiveTeam = () => {
      fetchTeamMembers(fallbackTeam).then((list) => {
        if (!alive || !Array.isArray(list) || !list.length) return
        setTeamMembers(list)
      })
    }

    const syncLiveServices = () => {
      fetchPublicServices(fallbackServiceCategories).then((cats) => {
        if (!alive || !Array.isArray(cats) || !cats.length) return
        setServiceCategoriesLive(cats)
      })
    }

    const syncLiveSiteConfig = () => {
      fetchSiteConfig().then((cfg) => {
        if (!alive) return
        if (cfg) {
          setSiteConfig(cfg)
          writeCachedSiteConfig(cfg)
        }
        setSiteConfigChecked(true)
      })
    }

    const syncLiveBlogs = () => {
      fetchPublicBlogs().then((posts) => {
        if (!alive || !Array.isArray(posts)) return
        setLiveBlogs(posts)
      })
    }

    // Use module-level prefetched config ONLY on the very first mount; on every subsequent
    // route navigation (such as leaving /admin/settings), always fetch fresh live config.
    if (!initialSiteConfigConsumed) {
      initialSiteConfigConsumed = true
      initialSiteConfigPromise.then((cfg) => {
        if (!alive) return
        if (cfg) {
          setSiteConfig(cfg)
          writeCachedSiteConfig(cfg)
          setSiteConfigChecked(true)
        } else {
          syncLiveSiteConfig()
        }
      })
    } else {
      syncLiveSiteConfig()
    }

    syncLiveProjects()
    syncLiveTeam()
    syncLiveServices()
    syncLiveBlogs()

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncLiveProjects()
        syncLiveTeam()
        syncLiveServices()
        syncLiveSiteConfig()
        syncLiveBlogs()
      }
    }
    const onStorage = (e) => {
      if (e.key === 'sa-projects-sync') syncLiveProjects()
      if (e.key === 'sa-team-sync') syncLiveTeam()
      if (e.key === 'sa-services-sync') syncLiveServices()
      if (e.key === 'sa-site-config-sync') syncLiveSiteConfig()
      if (e.key === 'sa-blogs-sync') syncLiveBlogs()
    }

    window.addEventListener('focus', syncLiveProjects)
    window.addEventListener('focus', syncLiveTeam)
    window.addEventListener('focus', syncLiveServices)
    window.addEventListener('focus', syncLiveSiteConfig)
    window.addEventListener('focus', syncLiveBlogs)
    window.addEventListener('sa-projects-sync', syncLiveProjects)
    window.addEventListener('sa-team-sync', syncLiveTeam)
    window.addEventListener('sa-services-sync', syncLiveServices)
    window.addEventListener('sa-site-config-sync', syncLiveSiteConfig)
    window.addEventListener('sa-blogs-sync', syncLiveBlogs)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      alive = false
      window.removeEventListener('focus', syncLiveProjects)
      window.removeEventListener('focus', syncLiveTeam)
      window.removeEventListener('focus', syncLiveServices)
      window.removeEventListener('focus', syncLiveSiteConfig)
      window.removeEventListener('focus', syncLiveBlogs)
      window.removeEventListener('sa-projects-sync', syncLiveProjects)
      window.removeEventListener('sa-team-sync', syncLiveTeam)
      window.removeEventListener('sa-services-sync', syncLiveServices)
      window.removeEventListener('sa-site-config-sync', syncLiveSiteConfig)
      window.removeEventListener('sa-blogs-sync', syncLiveBlogs)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [isAdminRoute, pathname])

  // Apply dynamic favicon from Website Settings when configured
  useEffect(() => {
    const customFavicon = siteConfig?.settings?.favicon
    if (!customFavicon || typeof document === 'undefined') return
    const link = document.querySelector("link[rel~='icon']")
    if (link) link.href = customFavicon
  }, [siteConfig?.settings?.favicon])

  useEffect(() => {
    if (menu) {
      document.body.style.overflow = 'hidden'
      pauseScroll()
    } else {
      document.body.style.overflow = ''
      resumeScroll()
    }
    return () => {
      document.body.style.overflow = ''
      resumeScroll()
    }
  }, [menu])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleRequestQuote = (preset = {}) => {
    const nextPreset = { ...preset, _ts: Date.now() }
    setInquiryPreset(nextPreset)
    setMenu(false)
    resumeScroll()
    navigate('/contact', { state: { inquiryPreset: nextPreset } })
  }

  const siteSettings = siteConfig?.settings || null
  const isMaintenanceActive = Boolean(!isAdminRoute && siteSettings?.maintenanceMode)

  useEffect(() => {
    if (!isMaintenanceActive) return undefined
    window.scrollTo({ top: 0, behavior: 'auto' })
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    pauseScroll()
    return () => {
      document.documentElement.style.overflow = ''
      document.body.style.overflow = ''
      resumeScroll()
    }
  }, [isMaintenanceActive])

  // Wait briefly on first public load until live site-config status is verified so Maintenance Mode
  // never flashes mid-scroll after the homepage has already appeared.
  if (!isAdminRoute && !siteConfigChecked) {
    return (
      <main
        aria-label="Loading website"
        className="fixed inset-0 z-[200] flex items-center justify-center bg-canvas px-4 text-foreground"
      >
        <img
          src={siteSettings?.logo || '/sa-logo.png'}
          alt=""
          aria-hidden="true"
          width="44"
          height="44"
          className="h-11 w-11 animate-pulse object-contain"
        />
      </main>
    )
  }

  if (isMaintenanceActive) {
    const waDigits = String(siteSettings?.whatsappNumber || '+923186887951').replace(/[^\d]/g, '')
    return (
      <main className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-canvas px-4 py-12 text-foreground">
        <div className="w-full max-w-lg space-y-6 rounded-[18px] border border-line bg-surface p-7 text-center shadow-2xl sm:p-10">
          <img
            src={siteSettings?.logo || '/sa-logo.png'}
            alt={siteSettings?.agencyName || 'Syed Ahmad Digital'}
            className="mx-auto h-12 w-12 object-contain"
          />
          <div className="space-y-2">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent-text">
              Scheduled Maintenance
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-[-0.025em] text-foreground sm:text-3xl">
              {siteSettings?.maintenanceHeading || 'We are upgrading our website.'}
            </h1>
            <p className="text-[15px] leading-relaxed text-secondary">
              {siteSettings?.maintenanceMessage ||
                'Syed Ahmad Digital is undergoing scheduled maintenance and will be back shortly.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-navy hover:bg-[#47DEF2]"
            >
              WhatsApp Us ↗
            </a>
            <a
              href={`mailto:${siteSettings?.email || 'syedahmaddigital@gmail.com'}`}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-line-strong px-5 text-[14px] font-medium text-foreground hover:bg-canvas"
            >
              {siteSettings?.email || 'syedahmaddigital@gmail.com'}
            </a>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="text-[12px] text-secondary/75 underline hover:text-accent-text"
            >
              Admin Sign In
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <>
      {!isAdminRoute && (
        <Navbar
          scrolled={scrolled}
          menu={menu}
          setMenu={setMenu}
          theme={theme}
          toggleTheme={toggleTheme}
          siteSettings={siteSettings}
        />
      )}

      <main className="relative z-10 w-full overflow-x-clip">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  projects={projects}
                  teamMembers={teamMembers}
                  homepageConfig={siteConfig?.homepage || null}
                  onRequestQuote={handleRequestQuote}
                />
              }
            />
            <Route
              path="/services"
              element={
                <ServicesPage
                  categories={serviceCategoriesLive}
                  onRequestQuote={handleRequestQuote}
                />
              }
            />
            <Route
              path="/services/:slug"
              element={
                <ServiceDetailPage
                  projects={projects}
                  categories={serviceCategoriesLive}
                />
              }
            />
            <Route
              path="/work"
              element={<WorkPage projects={projects} onRequestQuote={handleRequestQuote} />}
            />
            <Route path="/work/:slug" element={<ProjectDetailPage projects={projects} />} />
            <Route path="/ai-automation" element={<AiAutomationPage />} />
            <Route path="/industries" element={<IndustriesPage />} />
            <Route path="/industries/:slug" element={<IndustryDetailPage projects={projects} />} />
            <Route
              path="/about"
              element={<AboutPage teamMembers={teamMembers} onRequestQuote={handleRequestQuote} />}
            />
            <Route path="/team" element={<TeamPage teamMembers={teamMembers} />} />
            <Route path="/contact" element={<ContactPage inquiryPreset={inquiryPreset} />} />
            <Route path="/blog" element={<BlogPage liveBlogs={liveBlogs} />} />
            <Route path="/blog/:slug" element={<BlogPostPage liveBlogs={liveBlogs} />} />
            <Route
              path="/privacy-policy"
              element={<LegalPage pageKey="privacy-policy" legalConfig={siteConfig?.legal?.privacyPolicy} />}
            />
            <Route
              path="/terms-and-conditions"
              element={<LegalPage pageKey="terms-and-conditions" legalConfig={siteConfig?.legal?.termsAndConditions} />}
            />
            <Route
              path="/cookie-policy"
              element={<LegalPage pageKey="cookie-policy" legalConfig={siteConfig?.legal?.cookiePolicy} />}
            />
            <Route
              path="/admin/accept-invitation"
              element={<AcceptInvitationPage />}
            />
            <Route
              path="/admin"
              element={<AdminLayout theme={theme} toggleTheme={toggleTheme} />}
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="homepage" element={<AdminHomepagePage />} />
              <Route path="inquiries" element={<AdminInquiriesPage />} />
              <Route path="projects" element={<AdminProjectsPage />} />
              <Route path="services" element={<AdminServicesPage />} />
              <Route path="team" element={<AdminTeamPage />} />
              <Route path="blogs" element={<AdminBlogsPage />} />
              <Route path="media" element={<AdminMediaPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="security" element={<AdminSecurityPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        {!isAdminRoute && <Footer siteSettings={siteSettings} />}
      </main>

      {!isAdminRoute && <BackToTop hidden={menu} />}
    </>
  )
}
