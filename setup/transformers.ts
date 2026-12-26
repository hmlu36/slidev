import type { MarkdownTransformContext } from '@slidev/types'

// 匹配常見和弦記號（例如 [1]、[1/3]、[4maj7]、[6m/5]、[2/4#]、[Am7]、[G/B]），
// 排除含中文的方括號標題（如 # 我們愛 [讓世界不一樣]）與 Markdown 連結 [text](url)。
const CHORD_RE = /\[(?=[0-9A-Za-z#b♯♭/+\-.°øΔ() ]*[0-9A-Za-z])([0-9A-Za-z#b♯♭/+\-.°øΔ() ]+)\](?!\()/g

function isChordHidden(ctx: MarkdownTransformContext): boolean {
  const slideFm = ctx.slide?.frontmatter
  if (slideFm?.hideChords !== undefined) {
    return slideFm.hideChords === true
  }

  const filepath = ctx.slide?.source?.filepath
  if (filepath) {
    const firstSlideFm = ctx.options?.data?.markdownFiles?.[filepath]?.slides?.[0]?.frontmatter
    if (firstSlideFm?.hideChords !== undefined) {
      return firstSlideFm.hideChords === true
    }
  }

  return ctx.options?.data?.headmatter?.hideChords === true
}

function transformChords(ctx: MarkdownTransformContext) {
  if (!ctx.slide) return

  const code = ctx.s.original
  if (!code.includes('[')) return

  const hidden = isChordHidden(ctx)
  let pos = 0
  let inCodeBlock = false
  let fenceChar = ''
  let fenceLen = 0

  while (pos < code.length) {
    const nlIdx = code.indexOf('\n', pos)
    const lineEnd = nlIdx === -1 ? code.length : nlIdx
    const rawLine = code.slice(pos, lineEnd)
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
    const trimmed = line.trimStart()

    if (!inCodeBlock) {
      const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/)
      if (fenceMatch) {
        inCodeBlock = true
        fenceChar = fenceMatch[1][0]
        fenceLen = fenceMatch[1].length
      } else {
        const h1Match = line.match(/^([ \t]*#[ \t]+)(.+)$/)
        if (h1Match && h1Match[2].includes('[')) {
          const prefixLen = h1Match[1].length
          const content = h1Match[2]
          CHORD_RE.lastIndex = 0
          let match: RegExpExecArray | null
          while ((match = CHORD_RE.exec(content)) !== null) {
            const start = pos + prefixLen + match.index
            const end = start + match[0].length
            if (hidden) {
              ctx.s.remove(start, end)
            } else {
              ctx.s.overwrite(start, end, `<span class="chord-pair"><span class="chord">${match[1]}</span></span>`)
            }
          }
        }
      }
    } else if (new RegExp(`^${fenceChar}{${fenceLen},}[ \\t]*$`).test(trimmed)) {
      inCodeBlock = false
    }

    pos = nlIdx === -1 ? code.length : nlIdx + 1
  }
}

export default () => ({
  pre: [transformChords],
})
