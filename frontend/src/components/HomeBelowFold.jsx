import {
  About,
  Contact,
  FAQ,
  Industries,
  Process,
  Services,
} from './Sections.jsx'

export default function HomeBelowFold({ founder, homepageConfig, onRequestQuote }) {
  const sections = homepageConfig?.sections || {}
  return (
    <>
      {sections.services !== false && <Services onRequestQuote={onRequestQuote} />}
      {sections.industries !== false && <Industries onRequestQuote={onRequestQuote} />}
      {sections.process !== false && <Process onRequestQuote={onRequestQuote} />}
      {sections.about !== false && <About founder={founder} homepageConfig={homepageConfig} />}
      {sections.faq !== false && <FAQ />}
      {sections.contact !== false && <Contact embedded />}
    </>
  )
}
