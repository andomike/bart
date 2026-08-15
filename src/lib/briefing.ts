import { findCitations, quoteOrUnknown, tokenize } from './grounding'
import type { BriefSection, CaseBrief, Citation, Reading } from './types'

function detectCaseName(text: string): string {
  const patterns = [
    /([A-Z][A-Za-z'.-]+(?:\s+[A-Z][A-Za-z'.-]+)*)\s+v\.?\s+([A-Z][A-Za-z'.-]+(?:\s+[A-Z][A-Za-z'.-]+)*)/,
    /^([^\n]{5,80})\n/,
  ]
  for (const p of patterns) {
    const m = text.match(p)
    if (m) {
      if (m[2]) return `${m[1]} v. ${m[2]}`
      return m[1].trim()
    }
  }
  return 'Case name not clearly identified in the provided text'
}

function sectionFromQuery(
  label: string,
  queries: string[],
  readings: Reading[],
): BriefSection {
  const all: Citation[] = []
  for (const q of queries) {
    for (const c of findCitations(readings, q, 2, 0.06)) {
      if (!all.some((x) => x.excerpt === c.excerpt && x.sourceId === c.sourceId)) {
        all.push(c)
      }
    }
  }
  const top = all.slice(0, 3)
  return {
    label,
    content: quoteOrUnknown(top),
    citations: top,
  }
}

export function buildExtractiveBrief(readings: Reading[]): CaseBrief {
  if (!readings.length || readings.every((r) => !r.text.trim())) {
    return {
      caseName: 'No reading loaded',
      sections: [],
      warnings: [
        'Add assigned reading (paste, PDF, or browser capture) before briefing. Bart will not invent a case.',
      ],
    }
  }

  const combined = readings.map((r) => r.text).join('\n\n')
  const caseName = detectCaseName(combined)

  const sections: BriefSection[] = [
    sectionFromQuery(
      'Facts',
      ['facts of the case', 'plaintiff defendant', 'occurred', 'alleged', 'injured', 'contract', 'accident'],
      readings,
    ),
    sectionFromQuery(
      'Procedural History',
      ['district court', 'court of appeals', 'affirmed', 'reversed', 'remanded', 'judgment', 'trial court'],
      readings,
    ),
    sectionFromQuery(
      'Issue',
      ['whether', 'question presented', 'issue', 'must decide', 'we are asked'],
      readings,
    ),
    sectionFromQuery(
      'Holding / Rule',
      ['held that', 'we hold', 'rule', 'therefore', 'judgment is', 'concluded'],
      readings,
    ),
    sectionFromQuery(
      'Reasoning',
      ['because', 'reasoning', 'policy', 'precedent', 'accordingly', 'in light of'],
      readings,
    ),
  ]

  const warnings: string[] = [
    'This brief is extractive: every answer is a quote or paraphrase drawn only from your provided text.',
    'If a section says "Not stated in the provided reading," the source material did not support that slot — do not fill it from memory in class unless you verify elsewhere.',
  ]

  const empty = sections.filter((s) => s.content.startsWith('Not stated'))
  if (empty.length) {
    warnings.push(
      `${empty.length} section(s) lacked clear support in the uploaded text. Upload more of the opinion or casebook notes.`,
    )
  }

  // Soft check: if almost no tokens overlap legal markers, warn
  const legalHints = tokenize(
    'court plaintiff defendant held affirmed reversed judgment opinion justice',
  )
  const textTokens = new Set(tokenize(combined))
  const hits = legalHints.filter((t) => textTokens.has(t)).length
  if (hits < 2) {
    warnings.push(
      'The text may not be a judicial opinion. Bart still refuses to invent case law — double-check you pasted the right assignment.',
    )
  }

  return { caseName, sections, warnings }
}
