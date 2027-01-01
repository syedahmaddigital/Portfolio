function DiagonalArrow({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}

export default function TeamMemberCard({ member }) {
  const skills =
    Array.isArray(member.skills) && member.skills.length
      ? member.skills
      : Array.isArray(member.expertise)
        ? member.expertise
        : []
  const metaRight = [member.department, member.experience, member.location]
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ')

  return (
    <article className="group flex h-full flex-col">
      {/* Unobstructed Editorial Portrait */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] bg-surface">
        {member.photo ? (
          <img
            src={member.photo}
            alt={member.photoAlt || `${member.fullName}, ${member.designation}`}
            loading="lazy"
            decoding="async"
            width="720"
            height="900"
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.025]"
          />
        ) : (
          <div className="grid h-full w-full place-content-center bg-navy font-display text-4xl font-extrabold text-accent-text">
            {(member.fullName || 'SA').slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>

      {/* Clean Editorial Typography */}
      <div className="mt-5 flex flex-1 flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-text">
              {member.designation}
            </p>
            {metaRight && (
              <span className="text-[12px] text-secondary">{metaRight}</span>
            )}
          </div>

          <h3 className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.025em] text-foreground">
            {member.fullName}
          </h3>

          {member.bio && (
            <p className="text-[14.5px] leading-[1.68] text-secondary">{member.bio}</p>
          )}

          {skills.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary">
                Skills &amp; Expertise
              </p>
              <p className="mt-1.5 text-[13.5px] font-medium leading-relaxed text-foreground">
                {skills.join(' · ')}
              </p>
            </div>
          )}
        </div>

        {(member.linkedin || member.github || member.portfolioUrl) && (
          <div className="flex flex-wrap items-center gap-5 border-t border-line pt-4 text-[13.5px] font-semibold">
            {member.linkedin && (
              <a
                href={member.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-foreground transition-colors hover:text-accent-text"
              >
                <span>LinkedIn</span>
                <DiagonalArrow className="h-3.5 w-3.5" />
              </a>
            )}
            {member.github && (
              <a
                href={member.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-secondary transition-colors hover:text-accent-text"
              >
                <span>GitHub</span>
                <DiagonalArrow className="h-3.5 w-3.5" />
              </a>
            )}
            {member.portfolioUrl && (
              <a
                href={member.portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-secondary transition-colors hover:text-accent-text"
              >
                <span>Portfolio</span>
                <DiagonalArrow className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
