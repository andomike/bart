import type { PublicCaseHit } from './types'

/**
 * CourtListener is a free public legal research API (Free Law Project).
 * We only surface real opinions with links — never fabricated citations.
 */
const SEARCH_URL = 'https://www.courtlistener.com/api/rest/v4/search/'

interface CourtListenerSearchResponse {
  count?: number
  results?: Array<{
    id?: number
    caseName?: string
    caseNameFull?: string
    citation?: string[]
    court?: string
    dateFiled?: string
    absolute_url?: string
    snippet?: string
  }>
}

export async function searchPublicCases(
  query: string,
  signal?: AbortSignal,
): Promise<PublicCaseHit[]> {
  const q = query.trim()
  if (!q) return []

  const url = new URL(SEARCH_URL)
  url.searchParams.set('q', q)
  url.searchParams.set('type', 'o') // opinions
  url.searchParams.set('order_by', 'score desc')
  url.searchParams.set('page_size', '8')

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!res.ok) {
    throw new Error(`CourtListener search failed (${res.status}). Try again later.`)
  }

  const data = (await res.json()) as CourtListenerSearchResponse
  const results = data.results ?? []

  return results
    .filter((r) => r.id && (r.caseName || r.caseNameFull) && r.absolute_url)
    .map((r) => ({
      id: r.id as number,
      caseName: (r.caseNameFull || r.caseName || 'Untitled').trim(),
      citation: (r.citation ?? []).filter(Boolean).join('; ') || 'Citation not listed',
      court: r.court || 'Court not listed',
      dateFiled: r.dateFiled || '',
      absoluteUrl: `https://www.courtlistener.com${r.absolute_url}`,
      snippet: stripHtml(r.snippet || ''),
    }))
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export async function fetchOpinionText(
  absoluteUrl: string,
  signal?: AbortSignal,
): Promise<string> {
  // CourtListener HTML pages are public; we fetch the opinion page and extract
  // readable text for local grounding. Prefer the REST opinion endpoint when
  // we can parse an ID from the URL.
  const opinionMatch = absoluteUrl.match(/\/opinion\/(\d+)\//)
  if (opinionMatch) {
    const api = `https://www.courtlistener.com/api/rest/v4/opinions/${opinionMatch[1]}/`
    const res = await fetch(api, { headers: { Accept: 'application/json' }, signal })
    if (res.ok) {
      const data = (await res.json()) as {
        plain_text?: string
        html_with_citations?: string
        html?: string
      }
      if (data.plain_text?.trim()) return data.plain_text.trim()
      const html = data.html_with_citations || data.html
      if (html) return stripHtml(html)
    }
  }

  const res = await fetch(absoluteUrl, { signal })
  if (!res.ok) throw new Error(`Could not fetch opinion (${res.status})`)
  const html = await res.text()
  return stripHtml(html).slice(0, 120_000)
}
