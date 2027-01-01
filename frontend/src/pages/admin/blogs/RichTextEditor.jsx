import { useEffect, useRef, useState } from 'react'

const TOOLBAR_ACTIONS = [
  { id: 'bold', label: 'B', title: 'Bold', cmd: 'bold', cls: 'font-bold' },
  { id: 'italic', label: 'I', title: 'Italic', cmd: 'italic', cls: 'italic' },
  { id: 'underline', label: 'U', title: 'Underline', cmd: 'underline', cls: 'underline' },
  { id: 'h2', label: 'H2', title: 'Section Heading (H2)', cmd: 'formatBlock', arg: 'H2' },
  { id: 'h3', label: 'H3', title: 'Subheading (H3)', cmd: 'formatBlock', arg: 'H3' },
  { id: 'p', label: 'P', title: 'Paragraph', cmd: 'formatBlock', arg: 'P' },
  { id: 'ul', label: '• List', title: 'Bullet List', cmd: 'insertUnorderedList' },
  { id: 'ol', label: '1. List', title: 'Numbered List', cmd: 'insertOrderedList' },
  { id: 'quote', label: '“Quote”', title: 'Blockquote', cmd: 'formatBlock', arg: 'BLOCKQUOTE' },
]

function stripTags(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function RichTextEditor({ value = '', onChange, placeholder = 'Start writing your article...' }) {
  const editorRef = useRef(null)
  const [mode, setMode] = useState('visual') // 'visual' | 'html'
  const lastHtmlRef = useRef(value)

  useEffect(() => {
    if (mode !== 'visual' || !editorRef.current) return
    if (value !== lastHtmlRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || ''
      lastHtmlRef.current = value
    }
  }, [value, mode])

  useEffect(() => {
    if (mode === 'visual' && editorRef.current) {
      editorRef.current.innerHTML = value || ''
      lastHtmlRef.current = value
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const emitChange = () => {
    if (!editorRef.current) return
    const nextHtml = editorRef.current.innerHTML
    lastHtmlRef.current = nextHtml
    onChange?.(nextHtml)
  }

  const runCommand = (cmd, arg = null) => {
    if (mode !== 'visual' || !editorRef.current) return
    editorRef.current.focus()
    try {
      document.execCommand(cmd, false, arg)
    } catch {
      // ignore unsupported browser command
    }
    emitChange()
  }

  const handleInsertLink = () => {
    if (mode !== 'visual') return
    const url = window.prompt('Enter URL (e.g. https://syedahmad.site/services):', 'https://')
    if (!url || url === 'https://') return
    runCommand('createLink', url.trim())
  }

  const plainText = stripTags(value)
  const wordCount = plainText ? plainText.split(/\s+/).length : 0
  const estMinutes = Math.max(1, Math.ceil(wordCount / 200))

  return (
    <div className="overflow-hidden rounded-[12px] border border-line-strong bg-canvas">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/80 px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {TOOLBAR_ACTIONS.map((btn) => (
            <button
              key={btn.id}
              type="button"
              title={btn.title}
              disabled={mode !== 'visual'}
              onMouseDown={(e) => {
                e.preventDefault()
                runCommand(btn.cmd, btn.arg)
              }}
              className={`min-h-[30px] rounded-[7px] border border-transparent px-2 text-[12px] text-foreground transition-colors hover:border-line-strong hover:bg-canvas disabled:opacity-40 ${btn.cls || 'font-semibold'}`}
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            title="Insert Link"
            disabled={mode !== 'visual'}
            onMouseDown={(e) => {
              e.preventDefault()
              handleInsertLink()
            }}
            className="min-h-[30px] rounded-[7px] border border-transparent px-2 text-[12px] font-semibold text-accent-text hover:border-line-strong hover:bg-canvas disabled:opacity-40"
          >
            Link
          </button>
          <button
            type="button"
            title="Clear Formatting"
            disabled={mode !== 'visual'}
            onMouseDown={(e) => {
              e.preventDefault()
              runCommand('removeFormat')
            }}
            className="min-h-[30px] rounded-[7px] border border-transparent px-2 text-[12px] text-secondary hover:border-line-strong hover:bg-canvas hover:text-foreground disabled:opacity-40"
          >
            Clear
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11.5px] text-secondary">
          <span className="tabular-nums">
            {wordCount} words · ~{estMinutes} min read
          </span>
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'visual' ? 'html' : 'visual'))}
            className="rounded-[6px] border border-line px-2 py-0.5 font-semibold text-foreground hover:border-brand"
          >
            {mode === 'visual' ? 'HTML' : 'Visual'}
          </button>
        </div>
      </div>

      {/* Body */}
      {mode === 'visual' ? (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          data-placeholder={placeholder}
          className="admin-scroll min-h-[240px] max-h-[420px] overflow-y-auto px-4 py-3 text-[14.5px] leading-relaxed text-foreground outline-none [&_a]:text-accent-text [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-brand [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-secondary [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-[19px] [&_h2]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:font-display [&_h3]:text-[16px] [&_h3]:font-bold [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2.5 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 empty:before:pointer-events-none empty:before:text-secondary/60 empty:before:content-[attr(data-placeholder)]"
        />
      ) : (
        <textarea
          rows={11}
          value={value}
          onChange={(e) => {
            lastHtmlRef.current = e.target.value
            onChange?.(e.target.value)
          }}
          placeholder="<p>Write clean HTML content...</p>"
          className="admin-scroll min-h-[240px] w-full bg-canvas px-4 py-3 font-mono text-[13px] leading-relaxed text-foreground outline-none"
        />
      )}
    </div>
  )
}

