// Legal information drafts for Syed Ahmad Digital (https://syedahmad.site).
//
// IMPORTANT:
// - Set `isDraft: false` and fill `confirmedUpdatedAt` ONLY after the agency owner
//   and qualified legal counsel review, complete any missing business details,
//   and approve each policy for public indexing.
// - While `isDraft: true`, pages emit `<meta name="robots" content="noindex, nofollow">`
//   and are automatically excluded from sitemap.xml by scripts/prerender.mjs.

export const legalPages = {
  'privacy-policy': {
    slug: 'privacy-policy',
    navLabel: 'Privacy Policy',
    eyebrow: 'Legal Information',
    title: 'Privacy Policy',
    isDraft: true,
    confirmedUpdatedAt: null,
    reviewNotice:
      'Working draft aligned with the current implementation of syedahmad.site. Owner and legal review is recommended before removing the draft notice or enabling search indexing.',
    missingBusinessInfo: [
      'Confirmed legal business entity name or sole proprietorship registration status (if applicable).',
      'Confirmed business mailing address beyond Multan, Pakistan (if required by applicable local rules).',
      'Confirmed inquiry retention schedule and formal data deletion timeline.',
      'Legal review of applicable privacy obligations for your operating jurisdictions (do not claim GDPR or other regulatory compliance until verified).',
    ],
    summary:
      'How Syed Ahmad Digital handles information you share through syedahmad.site, contact forms, WhatsApp and email communication.',
    sections: [
      {
        id: 'information-collected',
        heading: '1. Information Collected',
        paragraphs: [
          'Syed Ahmad Digital collects only the information you voluntarily provide when you reach out about a project, service or question. You can browse syedahmad.site without creating an account or submitting personal details.',
        ],
        bullets: [
          'Contact details you enter or send directly, such as your full name, email address and optional phone or WhatsApp number.',
          'Optional business details you choose to include, such as your company or brand name and estimated budget.',
          'Project requirements, messages and any prefilled context (such as a selected service, industry or reference project) that you submit.',
          'Basic technical request information processed automatically by web hosting and server infrastructure (such as IP address for spam and rate-limit protection when a backend API is active).',
        ],
      },
      {
        id: 'contact-form-data',
        heading: '2. Contact Form Data',
        paragraphs: [
          'When you use the consultation form on syedahmad.site, the form validates your required fields (full name, email address, service required and project details) in your browser and checks an invisible anti-spam field before processing.',
          'Depending on how the live deployment is configured, submitting the form either sends your inquiry to our configured contact endpoint or formats your brief locally in your browser so you can send it directly via WhatsApp or your email client.',
        ],
      },
      {
        id: 'purpose-of-collection',
        heading: '3. Purpose of Collection',
        paragraphs: [
          'Information you share with Syed Ahmad Digital is used strictly to communicate with you and evaluate or deliver requested services:',
        ],
        bullets: [
          'Reviewing project inquiries and responding with clarifying questions, scope outlines or custom proposals.',
          'Coordinating active website, software, design, SEO or automation projects and ongoing technical support.',
          'Preventing automated spam or abusive repeated form submissions.',
        ],
        note: 'Syed Ahmad Digital does not sell, rent or trade your personal contact details to third parties.',
      },
      {
        id: 'data-storage',
        heading: '4. Data Storage',
        paragraphs: [
          'Storage depends on how you contact us and the active deployment environment:',
        ],
        bullets: [
          'If you send an inquiry through a connected backend API, inquiry records (including submitted fields, timestamps and request IP for rate limiting) are stored in a MongoDB database or a server-side inquiry log file (messages.jsonl) so inquiries are not lost.',
          'If a third-party form processor (such as Formspree) is configured via environment settings, submissions are transmitted to and stored by that service under its privacy terms.',
          'If no remote form backend is active, your browser prepares your message locally for you to send via WhatsApp or email, and no form payload is stored on a website database.',
          'Your display theme preference (dark or light mode) is stored locally on your device in browser localStorage under the key "sa-theme".',
        ],
      },
      {
        id: 'third-party-integrations',
        heading: '5. Third-Party Integrations',
        paragraphs: [
          'syedahmad.site relies on a small set of infrastructure and external services to operate and link to our official profiles:',
        ],
        bullets: [
          'Website hosting and content delivery infrastructure (Vercel), which processes standard HTTP request logs to serve pages reliably.',
          'Google Fonts (fonts.googleapis.com and fonts.gstatic.com) to load the Inter and Manrope typefaces.',
          'External links to live client websites and official profiles on GitHub, LinkedIn and Instagram. Visiting those external sites is governed by their own privacy policies.',
          'Optional form delivery (Formspree) or meeting scheduling links only when explicitly configured by Syed Ahmad Digital.',
        ],
      },
      {
        id: 'whatsapp-and-email',
        heading: '6. WhatsApp and Email Communication',
        paragraphs: [
          'If you choose to message Syed Ahmad Digital via WhatsApp (+92 323 6177455) or email (syedahmadmohayyudin@gmail.com), your messages are transmitted through WhatsApp (Meta) or your email provider and stored in our communication channels so we can reply and manage your project.',
          'Please avoid sending sensitive passwords, banking PINs or confidential credentials through unencrypted contact forms or initial introductory messages.',
        ],
      },
      {
        id: 'analytics',
        heading: '7. Analytics',
        paragraphs: [
          'As of the current codebase audit, syedahmad.site does not install third-party behavioral analytics, advertising pixels or session-recording scripts (such as Google Analytics, Meta Pixel, Hotjar or Microsoft Clarity).',
          'If privacy-conscious website analytics are added in the future, this Privacy Policy and the Cookie Policy will be updated before or upon activation.',
        ],
      },
      {
        id: 'ai-integrations',
        heading: '8. AI Integrations',
        paragraphs: [
          'While Syed Ahmad Digital offers AI chatbot and workflow automation services for client businesses, syedahmad.site itself does not currently send visitor browsing activity or contact form submissions to external AI APIs.',
          'The workflow diagram displayed on the AI & Automation page runs locally in your browser for visual explanation only. Any AI or automation tools built for a client project are scoped and documented separately under that client agreement.',
        ],
      },
      {
        id: 'data-retention',
        heading: '9. Data Retention',
        paragraphs: [
          'We keep project inquiry messages and client correspondence only for as long as reasonably needed to respond to your request, deliver agreed services, provide requested follow-up support or maintain ordinary business records.',
          'Specific fixed retention periods have not yet been formally established in this draft and should be confirmed by the agency owner during legal review.',
        ],
      },
      {
        id: 'data-protection',
        heading: '10. Data Protection',
        paragraphs: [
          'We take practical technical precautions appropriate for a founder-led agency, including HTTPS transport encryption on syedahmad.site, basic server-side input validation, rate limiting against automated abuse and limiting access to inquiry channels.',
          'No internet transmission or electronic storage method can be guaranteed completely risk-free, so we encourage sharing only information relevant to your inquiry.',
        ],
      },
      {
        id: 'user-requests',
        heading: '11. User Requests',
        paragraphs: [
          'You may contact us at any time to ask what inquiry information we hold about you, request corrections to inaccurate details or request deletion of inquiry records you previously sent through syedahmad.site.',
          'We will review and respond to reasonable requests directly after verifying that the request comes from the person who submitted the information.',
        ],
      },
      {
        id: 'contact-information',
        heading: '12. Contact Information',
        paragraphs: [
          'For privacy questions or requests regarding information shared with Syed Ahmad Digital, contact:',
        ],
        bullets: [
          'Agency: Syed Ahmad Digital (Founder-led by Syed Ahmad Mohayyudin)',
          'Location: Multan, Pakistan (serving clients remotely worldwide)',
          'Email: syedahmadmohayyudin@gmail.com',
          'WhatsApp: +92 323 6177455',
        ],
      },
    ],
  },

  'terms-and-conditions': {
    slug: 'terms-and-conditions',
    navLabel: 'Terms & Conditions',
    eyebrow: 'Legal Information',
    title: 'Terms and Conditions',
    isDraft: true,
    confirmedUpdatedAt: null,
    reviewNotice:
      'Draft terms prepared for Syed Ahmad Digital. Owner and legal review is required to confirm payment terms, revision limits, cancellation rules and governing jurisdiction before formal publication.',
    missingBusinessInfo: [
      'Confirmed legal entity name / registration details (sole proprietorship, partnership or registered company).',
      'Confirmed governing law and dispute resolution jurisdiction.',
      'Confirmed standard deposit/milestone payment terms and late-payment policy.',
      'Confirmed included revision rounds and change-request billing approach.',
      'Confirmed cancellation and refund terms.',
    ],
    summary:
      'Draft terms outlining website usage, project inquiries and general engagement principles for Syed Ahmad Digital.',
    sections: [
      {
        id: 'website-usage',
        heading: '1. Website Usage',
        paragraphs: [
          'syedahmad.site is operated by Syed Ahmad Digital to present our services, verified work, studio process and contact channels. By accessing this website, you agree to use it lawfully and not to attempt unauthorized access, disruptive scraping, spam submissions or interference with site availability.',
          'Information on this website is provided for general informational purposes and may be updated as our services and portfolio evolve.',
        ],
      },
      {
        id: 'service-inquiries',
        heading: '2. Service Inquiries',
        paragraphs: [
          'Submitting a consultation form, emailing us or messaging us on WhatsApp starts a conversation about your goals and does not by itself create a binding client contract or guarantee project availability.',
          'Listing an industry or service category on syedahmad.site indicates areas we can evaluate and scope, subject to confirming technical fit and project capacity.',
        ],
      },
      {
        id: 'project-scope',
        heading: '3. Project Scope',
        paragraphs: [
          'Every client project begins with a clearly defined written scope detailing pages, features, integrations, deliverables and responsibilities. Requests outside the agreed written scope are discussed and scoped transparently before extra work begins.',
        ],
      },
      {
        id: 'proposals-and-agreements',
        heading: '4. Proposals and Agreements',
        paragraphs: [
          'Actual project work is governed by the written proposal, quote or service agreement mutually confirmed by Syed Ahmad Digital and the client prior to kickoff. If any written project agreement differs from these general website terms, the specific project agreement controls for that engagement.',
        ],
      },
      {
        id: 'payments',
        heading: '5. Payments',
        paragraphs: [
          'Project pricing, currency, payment milestones and accepted payment methods are confirmed in writing inside your individual proposal before work starts.',
          'No fixed universal pricing, deposit percentage or penalty schedule is claimed on this website; exact payment terms are agreed per project.',
        ],
      },
      {
        id: 'revisions',
        heading: '6. Revisions',
        paragraphs: [
          'Feedback and reasonable refinements within the agreed scope are coordinated during review stages as outlined in your written project proposal.',
          'Substantial changes in direction, new features or additional pages requested after milestone approval may require an updated schedule and quote.',
        ],
      },
      {
        id: 'project-delivery',
        heading: '7. Project Delivery',
        paragraphs: [
          'Estimated timelines depend on project complexity and timely client feedback, content, approvals and required account access. Because every build varies, fixed universal turnaround times are not promised across all project types.',
          'Delivery and handover milestones are confirmed in writing for each project.',
        ],
      },
      {
        id: 'intellectual-property',
        heading: '8. Intellectual Property',
        paragraphs: [
          'All original branding, copy, layout design and graphics published on syedahmad.site belong to Syed Ahmad Digital unless attributed otherwise.',
          'For client engagements, once the project is completed and all agreed payments are settled in full, ownership of the custom website, source code and agreed project deliverables transfers to the client, subject to applicable licenses for open-source libraries, fonts or third-party tools used in the build.',
        ],
      },
      {
        id: 'third-party-services',
        heading: '9. Third-Party Services',
        paragraphs: [
          'Client projects frequently integrate external platforms such as hosting providers, domain registrars, payment gateways, email services, WhatsApp Business APIs, CRMs or AI model providers. Subscriptions, usage fees, uptime and policies of those third-party providers remain directly between the client and each provider.',
          'External links on syedahmad.site (including live client sites and social profiles) lead to third-party websites outside our ongoing control.',
        ],
      },
      {
        id: 'confidentiality',
        heading: '10. Confidentiality',
        paragraphs: [
          'We treat non-public business details, project briefs, credentials and internal documentation shared during inquiries or active projects with practical care and use them only to scope or deliver your project.',
          'If a project requires a formal Non-Disclosure Agreement (NDA), that can be reviewed and signed separately before sharing sensitive materials.',
        ],
      },
      {
        id: 'maintenance',
        heading: '11. Maintenance',
        paragraphs: [
          'Ongoing website updates, content edits, backups, performance checks or technical support after launch are available as agreed in your project handover or separate support arrangement.',
          'Without an active maintenance arrangement, third-party platform changes, browser updates or external service outages occurring after handover are outside initial build scope.',
        ],
      },
      {
        id: 'cancellation-and-refunds',
        heading: '12. Cancellation and Refunds',
        paragraphs: [
          'If either party needs to pause or end an active engagement, cancellation notice, handover of completed work and settlement for work already performed are handled according to the terms set out in your written project proposal or agreement.',
          'Specific refund percentages or cancellation fees are not standardized in this draft and should be confirmed by the agency owner and legal counsel prior to formal publication.',
        ],
      },
      {
        id: 'contact-details',
        heading: '13. Contact Details',
        paragraphs: [
          'Questions about these draft Terms and Conditions can be sent directly to:',
        ],
        bullets: [
          'Syed Ahmad Digital (Syed Ahmad Mohayyudin)',
          'Location: Multan, Pakistan',
          'Email: syedahmadmohayyudin@gmail.com',
          'WhatsApp: +92 323 6177455',
        ],
      },
    ],
  },

  'cookie-policy': {
    slug: 'cookie-policy',
    navLabel: 'Cookie Policy',
    eyebrow: 'Legal Information',
    title: 'Cookie Policy',
    isDraft: true,
    confirmedUpdatedAt: null,
    reviewNotice:
      'Audit-based draft documenting only browser storage and network technologies currently present in syedahmad.site. Review and update immediately if analytics, marketing pixels or cookies are added later.',
    missingBusinessInfo: [
      'Confirmation by the agency owner that no additional third-party scripts (such as Vercel Analytics, Google Analytics or ad tags) are injected via hosting dashboards.',
      'Legal review if targeted regions require specific consent disclosures once optional analytics are introduced.',
    ],
    summary:
      'Transparent audit of browser storage, cookies and tracking technologies actually used on syedahmad.site.',
    storageAudit: [
      {
        technology: 'Browser localStorage',
        name: 'sa-theme',
        status: 'Active (Essential UI Preference)',
        purpose: 'Stores your selected display mode ("dark" or "light") locally on your device so your chosen theme stays active across page reloads.',
      },
      {
        technology: 'First-Party Cookies (document.cookie)',
        name: 'None set by application code',
        status: 'Not Used',
        purpose: 'syedahmad.site frontend code does not create or read first-party tracking or advertising cookies.',
      },
      {
        technology: 'Browser sessionStorage',
        name: 'None set by application code',
        status: 'Not Used',
        purpose: 'Not used anywhere in the current frontend codebase.',
      },
      {
        technology: 'Analytics & Ad Trackers',
        name: 'None installed',
        status: 'Not Used',
        purpose: 'No Google Analytics, Meta Pixel, Hotjar, Clarity or third-party ad tracking scripts are installed in the codebase.',
      },
    ],
    sections: [
      {
        id: 'audit-overview',
        heading: '1. What This Website Actually Uses',
        paragraphs: [
          'We audited the actual frontend implementation of syedahmad.site to keep this policy accurate. The website is intentionally lightweight and avoids unnecessary tracking technologies.',
          'At present, syedahmad.site does not set first-party tracking cookies, does not use sessionStorage and does not load third-party advertising networks or behavioral analytics scripts.',
        ],
      },
      {
        id: 'local-storage',
        heading: '2. Functional Local Storage',
        paragraphs: [
          'The only client-side browser storage used by syedahmad.site is a single localStorage entry under the key "sa-theme". It stores either "dark" or "light" based on your theme toggle selection so the website remembers your visual preference on return visits.',
          'This value stays strictly inside your browser, contains no personal identity information and is not used to track you across other websites.',
        ],
      },
      {
        id: 'third-party-requests',
        heading: '3. External Resources & Linked Platforms',
        paragraphs: [
          'When pages load, your browser fetches web fonts from Google Fonts (fonts.googleapis.com and fonts.gstatic.com) and page assets from our hosting provider (Vercel). Standard network metadata (such as IP address and user agent) is handled by those providers to deliver files.',
          'If you click links to external websites (such as WhatsApp, GitHub, LinkedIn, Instagram or live client portfolio websites), those external platforms may set their own cookies under their respective policies.',
        ],
      },
      {
        id: 'no-cookie-banner',
        heading: '4. Why There Is No Cookie Consent Popup',
        paragraphs: [
          'Because syedahmad.site currently uses only a single functional theme preference in localStorage and runs no advertising or behavioral tracking cookies, we do not clutter your visit with an unnecessary cookie banner.',
          'If optional analytics or marketing cookies are ever introduced in the future, appropriate notice and controls will be evaluated and added before activation.',
        ],
      },
      {
        id: 'managing-storage',
        heading: '5. Managing or Clearing Browser Storage',
        paragraphs: [
          'You can inspect, block or clear localStorage and site data at any time through your browser settings (for example, under Privacy and Security or Site Data in Chrome, Safari, Edge or Firefox).',
          'Clearing site storage for syedahmad.site will simply reset the display theme to its default dark mode and will not block access to any page.',
        ],
      },
      {
        id: 'contact',
        heading: '6. Questions',
        paragraphs: [
          'If you have questions about how syedahmad.site uses browser storage, email syedahmadmohayyudin@gmail.com.',
        ],
      },
    ],
  },
}

export const legalNavList = Object.values(legalPages).map((doc) => ({
  slug: doc.slug,
  label: doc.navLabel || doc.title,
  to: `/${doc.slug}`,
}))
