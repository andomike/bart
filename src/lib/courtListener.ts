import type { PublicCaseHit } from './types'
import { getSettings } from './settings'

/**
 * CourtListener is a free public legal research API (Free Law Project).
 * We only surface real opinions with links — never fabricated citations.
 *
 * In the browser we call same-origin `/api/courtlistener/*` which Vite proxies
 * to CourtListener (no CORS). Outside the browser, call the public API directly.
 */
const BROWSER_PREFIX = '/api/courtlistener'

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
    cluster_id?: number
    opinions?: Array<{ id?: number; snippet?: string; type?: string }>
  }>
}

function authHeaders(): HeadersInit {
  const token = getSettings().courtListenerToken?.trim()
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (token) headers.Authorization = `Token ${token}`
  return headers
}

export async function searchPublicCases(
  query: string,
  signal?: AbortSignal,
): Promise<PublicCaseHit[]> {
  const q = query.trim()
  if (!q) return []

  const search = new URLSearchParams({
    q,
    type: 'o',
    order_by: 'score desc',
    page_size: '8',
  })

  const fetchUrl =
    typeof window !== 'undefined'
      ? `${BROWSER_PREFIX}/api/rest/v4/search/?${search}`
      : `https://www.courtlistener.com/api/rest/v4/search/?${search}`

  const res = await fetch(fetchUrl, {
    headers: authHeaders(),
    signal,
  })

  if (!res.ok) {
    throw new Error(`CourtListener search failed (${res.status}). Try again later.`)
  }

  const data = (await res.json()) as CourtListenerSearchResponse
  const results = data.results ?? []

  return results
    .filter((r) => (r.caseName || r.caseNameFull) && r.absolute_url)
    .map((r) => {
      const opinionId = r.opinions?.[0]?.id ?? r.id ?? r.cluster_id ?? 0
      const opinionSnippets = (r.opinions ?? [])
        .map((o) => stripHtml(o.snippet || ''))
        .filter(Boolean)
      const snippet = stripHtml(r.snippet || '') || opinionSnippets[0] || ''
      return {
        id: opinionId,
        caseName: (r.caseNameFull || r.caseName || 'Untitled').trim(),
        citation: (r.citation ?? []).filter(Boolean).join('; ') || 'Citation not listed',
        court: r.court || 'Court not listed',
        dateFiled: r.dateFiled || '',
        absoluteUrl: `https://www.courtlistener.com${r.absolute_url}`,
        snippet,
        opinionSnippets,
      }
    })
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

/**
 * Prefer full opinion text when a CourtListener API token is configured.
 * Otherwise return concatenated real search snippets (still authentic CourtListener text).
 */
export async function fetchOpinionText(
  hit: PublicCaseHit,
  signal?: AbortSignal,
): Promise<{ text: string; mode: 'full' | 'snippets' }> {
  const token = getSettings().courtListenerToken?.trim()
  if (token && hit.id) {
    const path = `/api/rest/v4/opinions/${hit.id}/`
    const fetchUrl =
      typeof window !== 'undefined'
        ? `${BROWSER_PREFIX}${path}`
        : `https://www.courtlistener.com${path}`
    const res = await fetch(fetchUrl, { headers: authHeaders(), signal })
    if (res.ok) {
      const data = (await res.json()) as {
        plain_text?: string
        html_with_citations?: string
        html?: string
      }
      if (data.plain_text?.trim()) {
        return { text: data.plain_text.trim(), mode: 'full' }
      }
      const html = data.html_with_citations || data.html
      if (html) return { text: stripHtml(html), mode: 'full' }
    }
  }

  const fromSnippets = hit.opinionSnippets.join('\n\n')
  if (fromSnippets.trim()) {
    return {
      text:
        `${hit.caseName}\n${hit.citation}\n${hit.court}\n${hit.dateFiled}\n\n` +
        `Source: ${hit.absoluteUrl}\n` +
        `(Imported from CourtListener search snippets — add a free API token in Settings for full opinion text.)\n\n` +
        fromSnippets,
      mode: 'snippets',
    }
  }

  if (hit.snippet.trim()) {
    return {
      text:
        `${hit.caseName}\n${hit.citation}\n\nSource: ${hit.absoluteUrl}\n\n${hit.snippet}`,
      mode: 'snippets',
    }
  }

  throw new Error(
    'No opinion text available. Open the CourtListener link and paste the opinion into Bart, or add a free CourtListener API token in Settings.',
  )
}
