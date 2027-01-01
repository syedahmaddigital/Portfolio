import { Suspense, lazy, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { brand, footerData } from '../data.js'

const AdminLoginModal = lazy(() => import('./AdminLoginModal.jsx'))

function SocialIcon({ id, className = 'h-[17px] w-[17px]' }) {
  switch (id) {
    case 'github':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.477 2 2 6.592 2 12.253c0 4.53 2.865 8.373 6.839 9.729.5.094.682-.222.682-.494 0-.244-.009-.889-.014-1.745-2.782.619-3.369-1.372-3.369-1.372-.455-1.181-1.11-1.495-1.11-1.495-.908-.636.069-.623.069-.623 1.003.072 1.531 1.054 1.531 1.054.892 1.565 2.341 1.113 2.91.851.091-.661.349-1.113.635-1.369-2.22-.259-4.555-1.137-4.555-5.061 0-1.118.39-2.032 1.029-2.749-.103-.259-.446-1.302.098-2.713 0 0 .84-.275 2.75 1.05A9.38 9.38 0 0 1 12 6.844c.85.004 1.705.118 2.504.345 1.909-1.325 2.748-1.05 2.748-1.05.546 1.411.202 2.454.1 2.713.64.717 1.028 1.631 1.028 2.749 0 3.934-2.339 4.799-4.566 5.053.359.317.679.942.679 1.899 0 1.37-.012 2.475-.012 2.811 0 .274.18.593.688.492C19.138 20.622 22 16.781 22 12.253 22 6.592 17.523 2 12 2Z" />
        </svg>
      )
    case 'linkedin':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.08c0-3.03-1.62-4.8-4.24-4.8-1.95 0-2.83 1.07-3.31 1.82V8.5H9.52c.04.96 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.89.26-.66.86-1.34 1.87-1.34 1.32 0 1.85 1.01 1.85 2.49V19.5h3.71v-6.42Z" />
        </svg>
      )
    case 'instagram':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      )
    default:
      return null
  }
}

function ChevronIcon({ open = false }) {
  return (
    <svg
      className={`h-4 w-4 text-[#98A2B3] transition-transform duration-200 ${open ? 'rotate-180 text-[#22D3EE]' : ''}`}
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

function DiagonalArrow({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}

function LockIcon({ unlocked = false, className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      {unlocked ? (
        <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
      ) : (
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      )}
    </svg>
  )
}

export default function Footer({ siteSettings }) {
  const navigate = useNavigate()
  const [openGroup, setOpenGroup] = useState(null)
  const [adminOpen, setAdminOpen] = useState(false)
  const [isAdminSignedIn, setIsAdminSignedIn] = useState(() => {
    if (typeof window === 'undefined') return false
    return Boolean(window.sessionStorage.getItem('sa-admin-token'))
  })

  const agencyName = siteSettings?.agencyName || brand.name
  const agencyShortName = siteSettings?.shortName || brand.shortName
  const agencyLogo = siteSettings?.logo || brand.logo
  const whatsappNumber = siteSettings?.whatsappNumber || brand.whatsappNumber
  const whatsappHref = siteSettings?.whatsappNumber
    ? `https://wa.me/${String(siteSettings.whatsappNumber).replace(/[^\d]/g, '')}`
    : brand.whatsappHref
  const agencyEmail = siteSettings?.email || brand.email
  const agencyLocation = siteSettings?.officeAddress || brand.location

  const activeSocials = (() => {
    if (!siteSettings?.socials) return brand.socials
    const list = [
      { id: 'linkedin', label: 'LinkedIn', href: siteSettings.socials.linkedin },
      { id: 'github', label: 'GitHub', href: siteSettings.socials.github },
      { id: 'instagram', label: 'Instagram', href: siteSettings.socials.instagram },
    ].filter((item) => item.href && item.href.trim())
    return list.length ? list : brand.socials
  })()

  const handleLockClick = () => {
    if (typeof window !== 'undefined' && window.sessionStorage.getItem('sa-admin-token')) {
      navigate('/admin')
      return
    }
    setAdminOpen(true)
  }

  const toggleGroup = (name) => {
    setOpenGroup((curr) => (curr === name ? null : name))
  }

  return (
    <footer
      id="footer"
      className="cv-auto relative z-20 border-t border-[rgba(255,255,255,0.08)] bg-[#080F1C] px-4 pt-10 pb-8 text-[#FFFFFF] sm:px-6 sm:pt-16 md:pt-20 lg:px-8"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-10 lg:grid-cols-12">
          {/* Column 1: Syed Ahmad Digital (Logo, Short Introduction & Existing Social Links) */}
          <div className="space-y-4 md:col-span-2 lg:col-span-4 lg:space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-left sm:gap-3"
              aria-label={agencyName}
            >
              <img
                src={agencyLogo}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                width="36"
                height="36"
                className="footer-logo h-8 w-8 shrink-0 object-contain sm:h-9 sm:w-9"
              />
              <span className="leading-tight">
                <span className="block font-display text-[15px] font-bold tracking-[-0.02em] text-[#FFFFFF] sm:text-[15.5px]">
                  {agencyShortName}{' '}
                </span>
                <span className="block text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#22D3EE] sm:text-[10px]">
                  {brand.subtitle}
                </span>
              </span>
            </Link>

            <p className="max-w-xs text-[14px] leading-[1.62] text-[#98A2B3] sm:text-[14.5px] sm:leading-[1.68]">
              Founder-led web development, custom software, design, SEO and AI automation agency based in {agencyLocation}, serving businesses worldwide.
            </p>

            <div className="flex items-center gap-3 pt-0.5">
              {activeSocials.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={soc.label}
                  title={soc.label}
                  className="grid h-10 w-10 place-content-center rounded-[9px] border border-[rgba(255,255,255,0.10)] text-[#98A2B3] transition-colors duration-200 hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                >
                  <SocialIcon id={soc.id} />
                </a>
              ))}
            </div>
          </div>

          {/* Mobile Compact Expandable Link Groups (< md) */}
          <div className="divide-y divide-[rgba(255,255,255,0.10)] border-y border-[rgba(255,255,255,0.10)] md:hidden">
            <div>
              <button
                type="button"
                aria-expanded={openGroup === 'company'}
                aria-controls="footer-company-links"
                onClick={() => toggleGroup('company')}
                className="flex min-h-[48px] w-full items-center justify-between py-3 text-left"
              >
                <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                  Company
                </span>
                <ChevronIcon open={openGroup === 'company'} />
              </button>
              {openGroup === 'company' && (
                <ul id="footer-company-links" className="grid grid-cols-2 gap-x-4 gap-y-1 pb-4">
                  {footerData.companyLinks.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className="inline-flex min-h-[38px] items-center text-[14px] text-[#98A2B3] transition-colors hover:text-[#FFFFFF]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <button
                type="button"
                aria-expanded={openGroup === 'services'}
                aria-controls="footer-service-links"
                onClick={() => toggleGroup('services')}
                className="flex min-h-[48px] w-full items-center justify-between py-3 text-left"
              >
                <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
                  Services
                </span>
                <ChevronIcon open={openGroup === 'services'} />
              </button>
              {openGroup === 'services' && (
                <ul id="footer-service-links" className="grid grid-cols-2 gap-x-4 gap-y-1 pb-4">
                  {footerData.serviceLinks.map((svc) => (
                    <li key={svc.to}>
                      <Link
                        to={svc.to}
                        className="inline-flex min-h-[38px] items-center text-[14px] text-[#98A2B3] transition-colors hover:text-[#FFFFFF]"
                      >
                        {svc.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Column 2: Company (Desktop md+) */}
          <div className="hidden md:block lg:col-span-2">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5">
              {footerData.companyLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-[14px] text-[#98A2B3] transition-colors duration-200 hover:text-[#FFFFFF]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Services (Desktop md+) */}
          <div className="hidden md:block lg:col-span-3">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
              Services
            </h3>
            <ul className="mt-4 space-y-2.5">
              {footerData.serviceLinks.map((svc) => (
                <li key={svc.to}>
                  <Link
                    to={svc.to}
                    className="text-[14px] text-[#98A2B3] transition-colors duration-200 hover:text-[#FFFFFF]"
                  >
                    {svc.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Get in Touch (WhatsApp, Email, Location & Consultation CTA) */}
          <div className="lg:col-span-3">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#22D3EE]">
              Get in Touch
            </h3>
            <div className="mt-3 space-y-2.5 text-[14px] text-[#98A2B3] md:mt-4 md:space-y-3">
              <p>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-[#FFFFFF] transition-colors duration-200 hover:text-[#22D3EE] md:min-h-0"
                >
                  <span>WhatsApp ({whatsappNumber})</span>
                  <DiagonalArrow className="h-3.5 w-3.5" />
                </a>
              </p>
              <p>
                <a
                  href={`mailto:${agencyEmail}`}
                  className="inline-flex min-h-[36px] items-center break-all text-[#FFFFFF] transition-colors duration-200 hover:text-[#22D3EE] md:min-h-0"
                >
                  {agencyEmail}
                </a>
              </p>
              <p className="text-[13px] leading-relaxed text-[#98A2B3]">
                {agencyLocation}
              </p>

              <div className="pt-2">
                <Link
                  to="/contact"
                  className="group inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[#22D3EE] px-4 py-2 text-[13.5px] font-semibold text-[#080F1C] transition-colors duration-200 hover:bg-[#47DEF2]"
                >
                  <span>Start a Consultation</span>
                  <DiagonalArrow className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Dynamic Copyright Year & Real Legal Routes */}
        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-[rgba(255,255,255,0.10)] pt-6 md:mt-14 md:flex-row md:items-center md:pt-7">
          <p className="text-[12.5px] text-[#98A2B3] sm:text-[13px]">
            © {new Date().getFullYear()} {agencyName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <nav
              id="footer-legal-nav"
              aria-label="Legal"
              className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-[#98A2B3]"
            >
              {footerData.legalLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="inline-flex min-h-[36px] items-center transition-colors duration-200 hover:text-[#FFFFFF] md:min-h-0"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <button
              type="button"
              onClick={handleLockClick}
              aria-label={isAdminSignedIn ? 'Open admin dashboard' : 'Admin login'}
              title={isAdminSignedIn ? 'Open Admin Dashboard' : 'Admin login'}
              className={`grid h-8 w-8 place-content-center rounded-[8px] border transition-colors duration-200 ${
                isAdminSignedIn
                  ? 'border-[#22D3EE]/50 text-[#22D3EE] hover:border-[#22D3EE]'
                  : 'border-[rgba(255,255,255,0.12)] text-[#98A2B3] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]'
              }`}
            >
              <LockIcon unlocked={isAdminSignedIn} />
            </button>
          </div>
        </div>
      </div>

      {adminOpen && (
        <Suspense fallback={null}>
          <AdminLoginModal
            open={adminOpen}
            onClose={() => setAdminOpen(false)}
            onAuthChange={setIsAdminSignedIn}
          />
        </Suspense>
      )}
    </footer>
  )
}
