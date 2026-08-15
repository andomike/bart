import type { AskResult, CaseBrief, ColdCallItem, Reading, Settings } from './types'
import { askGrounded, buildColdCallSheet } from './coldCall'
import { buildExtractiveBrief } from './briefing'
import { findCitations, integrityRefusal } from './grounding'

const SYSTEM_PROMPT = `You are Bart, a law-school cold-call prep assistant.

HARD RULES — never violate:
1. Use ONLY the SOURCE EXCERPTS provided in the user message.
2. Every factual claim must include a short verbatim quote from those excerpts.
3. If the excerpts do not support an answer, say exactly that you cannot answer from the provided reading. Do not guess.
4. NEVER invent cases, holdings, statutes, page numbers, hypos, or "typical" facts.
5. NEVER create fictional scenarios. Real information only.
6. Prefer the court's own language over paraphrase.
7. Format briefs as Facts / Issue / Holding / Reasoning when asked.
8. For cold-call answers, be concise and classroom-ready, still cited.`

export function getSettings(): Settings {
  try {
    const raw = localStorage.getItem('bart.settings')
    if (!raw) return { openaiApiKey: '', openaiModel: 'gpt-4o-mini' }
    return { openaiModel: 'gpt-4o-mini', ...JSON.parse(raw) }
  } catch {
    return { openaiApiKey: '', openaiModel: 'gpt-4o-mini' }
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem('bart.settings', JSON.stringify(settings))
}

function excerptsBlock(readings: Reading[], query: string): string {
  const citations = findCitations(readings, query, 6, 0.05)
  if (!citations.length) {
    // Fall back to head of each reading so the model still sees real text
    return readings
      .map((r) => `SOURCE: ${r.title}\n${r.text.slice(0, 3000)}`)
      .join('\n\n---\n\n')
  }
  return citations
    .map((c) => `SOURCE: ${c.sourceTitle}\nEXCERPT: ${c.excerpt}`)
    .join('\n\n')
}

async function chatComplete(
  settings: Settings,
  userContent: string,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: settings.openaiModel || 'gpt-4o-mini',
      temperature: 0,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ],
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`OpenAI error ${res.status}: ${errText.slice(0, 200)}`)
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  return data.choices?.[0]?.message?.content?.trim() || ''
}

export async function briefWithOptionalAi(
  readings: Reading[],
  signal?: AbortSignal,
): Promise<{ brief: CaseBrief; mode: 'extractive' | 'ai' }> {
  const extractive = buildExtractiveBrief(readings)
  const settings = getSettings()
  if (!settings.openaiApiKey || !readings.length) {
    return { brief: extractive, mode: 'extractive' }
  }

  try {
    const block = excerptsBlock(readings, 'facts issue holding reasoning judgment court')
    const content = await chatComplete(
      settings,
      `Create a cold-call case brief ONLY from these excerpts.\n\n${block}\n\n` +
        `Return markdown with headings: Case Name, Facts, Issue, Holding/Rule, Reasoning.\n` +
        `Under each heading include at least one verbatim quote from the excerpts.`,
      signal,
    )
    if (!content) return { brief: extractive, mode: 'extractive' }

    // Keep extractive citations as the audit trail; AI text is constrained to excerpts.
    return {
      brief: {
        caseName: extractive.caseName,
        sections: [
          {
            label: 'AI-assisted brief (grounded)',
            content,
            citations: extractive.sections.flatMap((s) => s.citations).slice(0, 8),
          },
          ...extractive.sections,
        ],
        warnings: [
          ...extractive.warnings,
          'AI mode was used with temperature 0 and excerpt-only prompting. Still verify quotes against your casebook.',
        ],
      },
      mode: 'ai',
    }
  } catch {
    return { brief: extractive, mode: 'extractive' }
  }
}

export async function askWithOptionalAi(
  readings: Reading[],
  question: string,
  signal?: AbortSignal,
): Promise<{ result: AskResult; mode: 'extractive' | 'ai' }> {
  const grounded = askGrounded(readings, question)
  const settings = getSettings()
  if (!settings.openaiApiKey || grounded.refused) {
    return { result: grounded, mode: 'extractive' }
  }

  try {
    const block = excerptsBlock(readings, question)
    const content = await chatComplete(
      settings,
      `Question: ${question}\n\nSOURCE EXCERPTS:\n${block}\n\n` +
        `Answer using only the excerpts. Quote them. If unsupported, refuse.`,
      signal,
    )
    if (!content) return { result: grounded, mode: 'extractive' }
    if (/cannot answer|not (stated|supported|in the (provided|source))/i.test(content)) {
      return {
        result: {
          answer: content,
          citations: grounded.citations,
          refused: true,
          refusalReason: 'ai-refused',
        },
        mode: 'ai',
      }
    }
    return {
      result: {
        answer: content,
        citations: grounded.citations,
        refused: false,
      },
      mode: 'ai',
    }
  } catch {
    return { result: grounded, mode: 'extractive' }
  }
}

export function coldCallSheet(readings: Reading[]): ColdCallItem[] {
  return buildColdCallSheet(readings)
}

export function refuse(topic: string): string {
  return integrityRefusal(topic)
}
