import { Suspense, lazy } from 'react'
import { Hero, Portfolio } from '../components/HeroAndPortfolio.jsx'
import SEO, { DEFAULT_HOME_DESCRIPTION } from '../components/ui/SEO.jsx'

const HomeBelowFold = lazy(() => import('../components/HomeBelowFold.jsx'))

export default function HomePage({ projects, teamMembers, onRequestQuote }) {
  const founder =
    (teamMembers || []).find((m) => m.memberType === 'Founder' || m.isFounder) ||
    (teamMembers || [])[0] ||
    null

  return (
    <>
      <SEO
        path="/"
        description={DEFAULT_HOME_DESCRIPTION}
      />
      <Hero projects={projects} />
      <Portfolio projects={projects} onRequestQuote={onRequestQuote} />
      <Suspense fallback={<div className="min-h-[600px]" aria-hidden="true" />}>
        <HomeBelowFold founder={founder} onRequestQuote={onRequestQuote} />
      </Suspense>
    </>
  )
}
