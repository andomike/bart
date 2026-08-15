import { findCitations, integrityRefusal, readingContainsEvidence } from './grounding'
import type { AskResult, ColdCallItem, Reading } from './types'

const COLD_CALL_PROMPTS: Array<{ question: string; query: string }> = [
  {
    question: 'What are the key facts of this case?',
    query: 'facts plaintiff defendant occurred alleged',
  },
  {
    question: 'What issue did the court decide?',
    query: 'whether issue question presented must decide',
  },
  {
    question: 'What was the holding?',
    query: 'held that we hold judgment affirmed reversed',
  },
  {
    question: 'What rule or principle comes out of this case?',
    query: 'rule principle doctrine therefore we conclude',
  },
  {
    question: 'What was the court’s main reasoning?',
    query: 'because reasoning policy precedent accordingly',
  },
  {
    question: 'How did the case get here procedurally?',
    query: 'district court appeals affirmed reversed remanded trial',
  },
  {
    question: 'Who won below, and who won here?',
    query: 'affirmed reversed judgment for plaintiff defendant',
  },
  {
    question: 'What authorities or prior cases does the court rely on?',
    query: 'citing see id precedent prior cases relied',
  },
]

function confidenceFromCitations(n: number): ColdCallItem['confidence'] {
  if (n >= 2) return 'high'
  if (n === 1) return 'medium'
  return 'low'
}

export function buildColdCallSheet(readings: Reading[]): ColdCallItem[] {
  if (!readings.length) return []

  const items: ColdCallItem[] = []
  for (const prompt of COLD_CALL_PROMPTS) {
    const citations = findCitations(readings, prompt.query, 3, 0.07)
    if (!citations.length) {
      items.push({
        question: prompt.question,
        answer: integrityRefusal(prompt.question),
        citations: [],
        confidence: 'low',
      })
      continue
    }
    const answer = citations
      .map(
        (c, i) =>
          `(${i + 1}) From “${c.sourceTitle}”: "${c.excerpt}"`,
      )
      .join('\n\n')
    items.push({
      question: prompt.question,
      answer,
      citations,
      confidence: confidenceFromCitations(citations.length),
    })
  }
  return items
}

function mentionedCases(question: string): string[] {
  const matches = question.matchAll(
    /([A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+)*)\s+v\.?\s+([A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+)*)/g,
  )
  return [...matches].map((m) => `${m[1]} v. ${m[2]}`.toLowerCase())
}

function corpusMentionsCase(readings: Reading[], caseName: string): boolean {
  const hay = readings.map((r) => r.text.toLowerCase()).join('\n')
  const [left, right] = caseName.split(/\s+v\.?\s+/)
  if (!left || !right) return hay.includes(caseName)
  return hay.includes(left) && hay.includes(right)
}

export function askGrounded(readings: Reading[], question: string): AskResult {
  const q = question.trim()
  if (!q) {
    return {
      answer: 'Ask a question about your assigned reading.',
      citations: [],
      refused: true,
      refusalReason: 'empty',
    }
  }

  if (!readings.length) {
    return {
      answer: integrityRefusal(q),
      citations: [],
      refused: true,
      refusalReason: 'no-reading',
    }
  }

  // Always block requests to invent or fabricate
  if (
    /\b(make up|invent|fabricat|fake facts|imagine if|suppose instead)\b/i.test(q) ||
    /\b(create|write|generate|craft)\b.{0,40}\bhypothetical\b/i.test(q) ||
    /\bhypothetical where\b/i.test(q)
  ) {
    return {
      answer:
        'Bart will not invent hypotheticals or alternate facts. Ask about what the provided reading actually says, or look up a real public opinion.',
      citations: [],
      refused: true,
      refusalReason: 'no-fiction',
    }
  }

  // Refuse questions about cases that are not in the loaded corpus
  for (const name of mentionedCases(q)) {
    if (!corpusMentionsCase(readings, name)) {
      return {
        answer: integrityRefusal(q),
        citations: [],
        refused: true,
        refusalReason: 'foreign-case',
      }
    }
  }

  const citations = findCitations(readings, q, 4, 0.14)
  if (!citations.length || !readingContainsEvidence(readings, q)) {
    return {
      answer: integrityRefusal(q),
      citations: [],
      refused: true,
      refusalReason: 'unsupported',
    }
  }

  const answer =
    `Based only on your provided reading:\n\n` +
    citations
      .map(
        (c, i) =>
          `${i + 1}. [${c.sourceTitle}] "${c.excerpt}"`,
      )
      .join('\n\n')

  return { answer, citations, refused: false }
}
