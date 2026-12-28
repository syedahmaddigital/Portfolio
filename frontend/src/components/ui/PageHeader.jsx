import Breadcrumbs from './Breadcrumbs.jsx'

export default function PageHeader({
  breadcrumbs = [],
  eyebrow,
  title,
  description,
  actions,
  compact = false,
  children,
}) {
  return (
    <section
      className={`relative border-b border-line bg-canvas px-4 sm:px-6 lg:px-8 ${
        compact
          ? 'pt-[76px] pb-5 sm:pt-[90px] sm:pb-6 md:pt-[94px] md:pb-6'
          : 'pt-[82px] pb-8 sm:pt-[100px] sm:pb-10 md:pt-[108px] md:pb-12'
      }`}
    >
      <div className="mx-auto w-full max-w-7xl">
        <Breadcrumbs items={breadcrumbs} />

        <div className={compact ? 'max-w-3xl space-y-2' : 'max-w-3xl space-y-2.5 sm:space-y-3.5'}>
          {eyebrow && (
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-accent-text sm:text-[12.5px]">
              {eyebrow}
            </p>
          )}

          <h1 className="font-display text-[clamp(1.9rem,3.8vw,3.35rem)] font-extrabold leading-[1.08] tracking-[-0.032em] text-foreground [text-wrap:balance]">
            {title}
          </h1>

          {description && (
            <p className="max-w-2xl text-[15px] leading-[1.6] text-secondary sm:text-[16.5px] sm:leading-[1.65]">
              {description}
            </p>
          )}

          {actions && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1.5 sm:gap-3.5 sm:pt-2.5">
              {actions}
            </div>
          )}
        </div>

        {children && <div className="mt-5 sm:mt-6">{children}</div>}
      </div>
    </section>
  )
}
