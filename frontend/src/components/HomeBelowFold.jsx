import {
  About,
  Contact,
  FAQ,
  Industries,
  Process,
  Services,
} from './Sections.jsx'

export default function HomeBelowFold({ founder, onRequestQuote }) {
  return (
    <>
      <Services onRequestQuote={onRequestQuote} />
      <Industries onRequestQuote={onRequestQuote} />
      <Process onRequestQuote={onRequestQuote} />
      <About founder={founder} />
      <FAQ />
      <Contact embedded />
    </>
  )
}
