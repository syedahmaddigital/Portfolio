export function AdminCard({ className = '', padding = 'p-5 sm:p-6', children }) {
  return (
    <div
      className={`min-w-0 rounded-[12px] border border-line bg-surface ${padding} ${className}`}
    >
      {children}
    </div>
  )
}

export function AdminButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  const sizeCls =
    size === 'sm'
      ? 'h-[34px] px-3 text-[13px]'
      : size === 'lg'
        ? 'h-[42px] px-5 text-[14px]'
        : 'h-[38px] px-3.5 text-[13.5px]'

  const variantCls = {
    primary:
      'bg-brand text-[#09090B] font-semibold hover:bg-[#38DCF4] active:bg-[#06B6D4] shadow-[0_1px_2px_rgba(0,0,0,0.25)]',
    secondary:
      'border border-line-strong bg-canvas-subtle text-foreground font-medium hover:bg-surface hover:border-[#52525B] [html[data-theme="light"]_&]:bg-white [html[data-theme="light"]_&]:hover:bg-[#F4F4F5]',
    ghost:
      'text-secondary font-medium hover:bg-canvas-subtle hover:text-foreground',
    danger:
      'border border-rose-500/35 bg-rose-500/10 text-rose-400 font-medium hover:bg-rose-500/18 [html[data-theme="light"]_&]:text-rose-700',
  }[variant]

  return (
    <button
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-[8px] transition-all duration-150 disabled:pointer-events-none disabled:opacity-45 ${sizeCls} ${variantCls} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function AdminBadge({ tone = 'default', dot = false, className = '', children }) {
  const toneCls = {
    default: 'border-line bg-canvas-subtle text-secondary',
    cyan: 'border-[#22D3EE]/30 bg-[#22D3EE]/10 text-accent-text',
    success:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 [html[data-theme="light"]_&]:text-emerald-700',
    warning:
      'border-amber-500/30 bg-amber-500/10 text-amber-400 [html[data-theme="light"]_&]:text-amber-700',
    danger:
      'border-rose-500/30 bg-rose-500/10 text-rose-400 [html[data-theme="light"]_&]:text-rose-700',
  }[tone]

  const dotCls = {
    default: 'bg-secondary',
    cyan: 'bg-[#22D3EE]',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
  }[tone]

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-medium leading-tight ${toneCls} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotCls}`} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  )
}

export function AdminPageHeader({ title, description, actions = null }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0 space-y-1">
        <h2 className="text-[26px] font-semibold leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[28px]">
          {title}
        </h2>
        {description && (
          <p className="max-w-2xl text-[14px] leading-[1.55] text-secondary">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

export function AdminToast({ toast, onDismiss }) {
  if (!toast?.text) return null
  const isError = toast.type === 'error'
  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[180] flex max-w-[380px] items-start gap-3 rounded-[12px] border border-line-strong bg-surface px-4 py-3 text-[13.5px] text-foreground shadow-[0_16px_40px_rgba(0,0,0,0.42)] animate-[adminToastIn_180ms_cubic-bezier(0.22,1,0.36,1)] [html[data-theme='light']_&]:shadow-[0_14px_34px_rgba(15,23,42,0.12)]"
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 grid h-5 w-5 shrink-0 place-content-center rounded-full text-[11px] font-bold ${
          isError
            ? 'bg-rose-500/15 text-rose-400 [html[data-theme="light"]_&]:text-rose-600'
            : 'bg-emerald-500/15 text-emerald-400 [html[data-theme="light"]_&]:text-emerald-600'
        }`}
      >
        {isError ? '!' : '✓'}
      </span>
      <p className="min-w-0 flex-1 leading-snug text-foreground">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="shrink-0 rounded p-0.5 text-secondary transition-colors hover:text-foreground"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
