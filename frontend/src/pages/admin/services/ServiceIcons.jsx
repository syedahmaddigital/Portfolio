export function ServiceIcon({ name = 'code', className = 'h-4 w-4' }) {
  switch (name) {
    case 'globe':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M2.8 10h14.4M10 2.5a11.5 11.5 0 0 1 0 15M10 2.5a11.5 11.5 0 0 0 0 15" />
        </svg>
      )
    case 'layers':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m10 2.8 7.2 3.8L10 10.4 2.8 6.6 10 2.8Z" />
          <path d="m2.8 10.2 7.2 3.8 7.2-3.8M2.8 13.6 10 17.4l7.2-3.8" />
        </svg>
      )
    case 'shopping':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.2 6.5h11.6l-.9 9.5a1.5 1.5 0 0 1-1.5 1.4H6.6a1.5 1.5 0 0 1-1.5-1.4L4.2 6.5Z" />
          <path d="M7.2 6.5V5.2a2.8 2.8 0 0 1 5.6 0v1.3" />
        </svg>
      )
    case 'sparkles':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m10 2.6 1.6 4.8 4.8 1.6-4.8 1.6L10 15.4l-1.6-4.8L3.6 9l4.8-1.6L10 2.6Z" />
          <path d="M15.8 13.6v2.8M14.4 15h2.8" />
        </svg>
      )
    case 'cpu':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5.5" y="5.5" width="9" height="9" rx="1.5" />
          <path d="M8 2.8v2.7M12 2.8v2.7M8 14.5v2.7M12 14.5v2.7M2.8 8h2.7M2.8 12h2.7M14.5 8h2.7M14.5 12h2.7" />
        </svg>
      )
    case 'palette':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 2.6a7.4 7.4 0 1 0 0 14.8h1.1a1.8 1.8 0 0 0 1.4-2.9 1.6 1.6 0 0 1 1.2-2.6h1.2a2.5 2.5 0 0 0 2.5-2.5A6.8 6.8 0 0 0 10 2.6Z" />
          <circle cx="7" cy="8.2" r="0.9" fill="currentColor" />
          <circle cx="10.2" cy="6.4" r="0.9" fill="currentColor" />
          <circle cx="13.2" cy="8.4" r="0.9" fill="currentColor" />
        </svg>
      )
    case 'search':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="9" r="5.8" />
          <path d="m16.8 16.8-3.6-3.6" />
        </svg>
      )
    case 'megaphone':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.2 8.2v3.6a1 1 0 0 0 1 1h2.4l6.2 3.2V4L6.6 7.2H4.2a1 1 0 0 0-1 1Z" />
          <path d="M15.4 7.8a3.2 3.2 0 0 1 0 4.4" />
        </svg>
      )
    case 'wrench':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12.5 3.6a4.1 4.1 0 0 0-5.1 5.1L3.3 12.8a1.6 1.6 0 0 0 2.3 2.3l4.1-4.1a4.1 4.1 0 0 0 5.1-5.1l-2.3 2.3-2.3-2.3 2.3-2.3Z" />
        </svg>
      )
    case 'database':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <ellipse cx="10" cy="5.2" rx="6.2" ry="2.4" />
          <path d="M3.8 5.2v9.6c0 1.3 2.8 2.4 6.2 2.4s6.2-1.1 6.2-2.4V5.2" />
          <path d="M3.8 10c0 1.3 2.8 2.4 6.2 2.4s6.2-1.1 6.2-2.4" />
        </svg>
      )
    case 'rocket':
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10.8 13.5 6.5 9.2c1.6-3.7 5.2-6 9.8-6.2-.2 4.6-2.5 8.2-6.2 9.8l.7.7Z" />
          <path d="m6.5 9.2-2.8 1.2 2.1 2.1M10.8 13.5l-1.2 2.8-2.1-2.1" />
          <circle cx="12.5" cy="7.5" r="1.1" fill="currentColor" />
        </svg>
      )
    default:
      return (
        <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m7 6-4 4 4 4M13 6l4 4-4 4M11.2 4.5 8.8 15.5" />
        </svg>
      )
  }
}
