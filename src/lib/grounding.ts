import type { Citation, Reading } from './types'

const STOP = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'as',
  'by', 'is', 'was', 'were', 'be', 'been', 'are', 'that', 'this', 'these', 'those',
  'with', 'from', 'it', 'its', 'he', 'she', 'they', 'we', 'you', 'his', 'her',
  'their', 'not', 'no', 'so', 'if', 'then', 'than', 'which', 'who', 'whom',
  'what', 'when', 'where', 'how', 'why', 'can', 'could', 'would', 'should',
  'may', 'might', 'shall', 'will', 'do', 'did', 'does', 'have', 'has', 'had',
])

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'-]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t))
}

export function splitPassages(text: string, maxLen = 700): string[] {
  const paras = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)

  const out: string[] = []
  for (const para of paras) {
    if (para.length <= maxLen) {
      out.push(para)
      continue
    }
    const sentences = para.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [para]
    let buf = ''
    for (const s of sentences) {
      if ((buf + ' ' + s).trim().length > maxLen && buf) {
        out.push(buf.trim())
        buf = s
      } else {
        buf = (buf + ' ' + s).trim()
      }
    }
    if (buf.trim()) out.push(buf.trim())
  }
  return out
}

export function scorePassage(queryTokens: string[], passage: string): number {
  if (!queryTokens.length) return 0
  const passageTokens = tokenize(passage)
  if (!passageTokens.length) return 0
  const counts = new Map<string, number>()
  for (const t of passageTokens) counts.set(t, (counts.get(t) ?? 0) + 1)
  let score = 0
  for (const t of queryTokens) {
    const c = counts.get(t) ?? 0
    if (c > 0) score += 1 + Math.log(1 + c)
  }
  // Prefer denser overlap
  return score / Math.sqrt(passageTokens.length)
}

export function findCitations(
  readings: Reading[],
  query: string,
  limit = 4,
  minScore = 0.08,
): Citation[] {
  const queryTokens = tokenize(query)
  const scored: Array<Citation & { score: number }> = []

  for (const reading of readings) {
    const passages = splitPassages(reading.text)
    for (const passage of passages) {
      const score = scorePassage(queryTokens, passage)
      if (score < minScore) continue
      const startIndex = reading.text.indexOf(passage)
      scored.push({
        excerpt: passage.length > 420 ? `${passage.slice(0, 417)}…` : passage,
        sourceId: reading.id,
        sourceTitle: reading.title,
        startIndex: startIndex < 0 ? 0 : startIndex,
        endIndex: startIndex < 0 ? passage.length : startIndex + passage.length,
        score,
      })
    }
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map(({ score: _s, ...c }) => c)
}

export function readingContainsEvidence(readings: Reading[], query: string): boolean {
  return findCitations(readings, query, 1, 0.12).length > 0
}

export function quoteOrUnknown(citations: Citation[]): string {
  if (!citations.length) {
    return 'Not stated in the provided reading.'
  }
  return citations.map((c) => `"${c.excerpt}"`).join('\n\n')
}

export function integrityRefusal(topic: string): string {
  return (
    `I cannot answer about "${topic}" from the materials you provided. ` +
    `Bart only uses your uploaded/captured reading and verified public case law — ` +
    `it will not invent facts, holdings, or hypotheticals. Add the relevant reading, ` +
    `or look up a real public opinion via Case Lookup.`
  )
}
