import { Suspense, lazy, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { fetchProjects, fetchPublicServices, fetchTeamMembers } from './api.js'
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
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage.jsx'))
const AdminInquiriesPage = lazy(() => import('./pages/admin/AdminInquiriesPage.jsx'))
const AdminProjectsPage = lazy(() => import('./pages/admin/AdminProjectsPage.jsx'))
const AdminServicesPage = lazy(() => import('./pages/admin/AdminServicesPage.jsx'))
const AdminTeamPage = lazy(() => import('./pages/admin/AdminTeamPage.jsx'))
const AdminBlogsPage = lazy(() => import('./pages/admin/AdminBlogsPage.jsx'))
const AdminMediaPage = lazy(() => import('./pages/admin/AdminMediaPage.jsx'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage.jsx'))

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

    syncLiveProjects()
    syncLiveTeam()
    syncLiveServices()

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncLiveProjects()
        syncLiveTeam()
        syncLiveServices()
      }
    }
    const onStorage = (e) => {
      if (e.key === 'sa-projects-sync') syncLiveProjects()
      if (e.key === 'sa-team-sync') syncLiveTeam()
      if (e.key === 'sa-services-sync') syncLiveServices()
    }

    window.addEventListener('focus', syncLiveProjects)
    window.addEventListener('focus', syncLiveTeam)
    window.addEventListener('focus', syncLiveServices)
    window.addEventListener('sa-projects-sync', syncLiveProjects)
    window.addEventListener('sa-team-sync', syncLiveTeam)
    window.addEventListener('sa-services-sync', syncLiveServices)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      alive = false
      window.removeEventListener('focus', syncLiveProjects)
      window.removeEventListener('focus', syncLiveTeam)
      window.removeEventListener('focus', syncLiveServices)
      window.removeEventListener('sa-projects-sync', syncLiveProjects)
      window.removeEventListener('sa-team-sync', syncLiveTeam)
      window.removeEventListener('sa-services-sync', syncLiveServices)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [isAdminRoute, pathname])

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

  return (
    <>
      {!isAdminRoute && (
        <Navbar
          scrolled={scrolled}
          menu={menu}
          setMenu={setMenu}
          theme={theme}
          toggleTheme={toggleTheme}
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
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/privacy-policy" element={<LegalPage pageKey="privacy-policy" />} />
            <Route
              path="/terms-and-conditions"
              element={<LegalPage pageKey="terms-and-conditions" />}
            />
            <Route path="/cookie-policy" element={<LegalPage pageKey="cookie-policy" />} />
            <Route
              path="/admin"
              element={<AdminLayout theme={theme} toggleTheme={toggleTheme} />}
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="inquiries" element={<AdminInquiriesPage />} />
              <Route path="projects" element={<AdminProjectsPage />} />
              <Route path="services" element={<AdminServicesPage />} />
              <Route path="team" element={<AdminTeamPage />} />
              <Route path="blogs" element={<AdminBlogsPage />} />
              <Route path="media" element={<AdminMediaPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        {!isAdminRoute && <Footer />}
      </main>

      {!isAdminRoute && <BackToTop hidden={menu} />}
    </>
  )
}
