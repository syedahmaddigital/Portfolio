// Lightweight, zero-dependency Markdown block parser, TOC extractor & reading-time helper.
// Supports ## H2, ### H3, paragraphs, unordered lists (- / *), blockquotes (>),
// and inline **bold**, `code`, and [label](href) links.

export function slugifyHeading(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export function estimateReadingTime(markdown = '') {
  const words = String(markdown)
    .replace(/[#*`[\]()>_~-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
  const mins = Math.max(2, Math.ceil(words / 210))
  return `${mins} min read`
}

export function formatDisplayDate(isoDate = '') {
  if (!isoDate) return ''
  const parsed = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export function parseMarkdown(markdown = '') {
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  const toc = []
  const usedIds = new Map()

  const makeId = (text) => {
    const base = slugifyHeading(text) || 'section'
    const count = usedIds.get(base) || 0
    usedIds.set(base, count + 1)
    return count === 0 ? base : `${base}-${count + 1}`
  }

  let i = 0
  while (i < lines.length) {
    const line = lines[i].trim()
    if (!line) {
      i += 1
      continue
    }

    if (line.startsWith('### ')) {
      const text = line.slice(4).trim()
      const id = makeId(text)
      toc.push({ id, text, level: 3 })
      blocks.push({ type: 'h3', id, text })
      i += 1
      continue
    }

    if (line.startsWith('## ')) {
      const text = line.slice(3).trim()
      const id = makeId(text)
      toc.push({ id, text, level: 2 })
      blocks.push({ type: 'h2', id, text })
      i += 1
      continue
    }

    if (line.startsWith('> ')) {
      const quoteLines = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim())
        i += 1
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') })
      continue
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      const items = []
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(lines[i].trim().slice(2).trim())
        i += 1
      }
      blocks.push({ type: 'list', items })
      continue
    }

    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('## ') &&
      !lines[i].trim().startsWith('### ') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('* ') &&
      !lines[i].trim().startsWith('> ')
    ) {
      paraLines.push(lines[i].trim())
      i += 1
    }
    blocks.push({ type: 'p', text: paraLines.join(' ') })
  }

  return { blocks, toc }
}

/**
 * Tokenizes inline Markdown (**bold**, `code`, [label](href)) into plain token objects
 * so React components can render internal <Link> and external <a> cleanly without dangerouslySetInnerHTML.
 */
export function tokenizeInline(text = '') {
  const tokens = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) })
    }
    const raw = match[0]
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'strong', value: raw.slice(2, -2) })
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) })
    } else {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw)
      if (linkMatch) {
        tokens.push({ type: 'link', label: linkMatch[1], href: linkMatch[2] })
      } else {
        tokens.push({ type: 'text', value: raw })
      }
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) })
  }

  return tokens
}
