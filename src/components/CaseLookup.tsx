import { useState, type FormEvent } from 'react'
import type { PublicCaseHit, Reading } from '../lib/types'
import { fetchOpinionText, searchPublicCases } from '../lib/courtListener'
import { newReadingId, upsertReading } from '../lib/storage'
import { EmptyState, Panel } from './Shell'

export function CaseLookup({
  onImport,
}: {
  onImport: (next: Reading[]) => void
}) {
  const [query, setQuery] = useState('Palsgraf v. Long Island')
  const [hits, setHits] = useState<PublicCaseHit[]>([])
  const [busy, setBusy] = useState(false)
  const [importing, setImporting] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  async function search(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setNote('')
    try {
      const results = await searchPublicCases(query)
      setHits(results)
      if (!results.length) setError('No public opinions found. Try a case name or citation.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
      setHits([])
    } finally {
      setBusy(false)
    }
  }

  async function importHit(hit: PublicCaseHit) {
    setImporting(hit.id)
    setError('')
    setNote('')
    try {
      const { text, mode } = await fetchOpinionText(hit)
      if (!text.trim()) {
        setError('Opinion text was empty. Open the CourtListener link and paste manually.')
        return
      }
      const reading: Reading = {
        id: newReadingId(),
        title: `${hit.caseName} (${hit.citation})`,
        text: text.slice(0, 200_000),
        source: 'courtlistener',
        createdAt: new Date().toISOString(),
        url: hit.absoluteUrl,
      }
      onImport(upsertReading(reading))
      setNote(
        mode === 'full'
          ? 'Imported full opinion text from CourtListener.'
          : 'Imported real CourtListener search snippets. Add a free API token in Settings for full opinions.',
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setImporting(null)
    }
  }

  return (
    <Panel eyebrow="Real cases" title="Public case lookup">
      <p className="lede">
        Search Free Law Project’s CourtListener for real opinions. Import authentic text into
        your reading library — never a fabricated summary.
      </p>
      <form className="row" onSubmit={(e) => void search(e)}>
        <input
          className="grow"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Case name or citation"
        />
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Searching…' : 'Search'}
        </button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      {note ? <p className="meta">{note}</p> : null}
      <div className="hit-list">
        {!hits.length ? (
          <EmptyState>Results appear here with links to the real opinion.</EmptyState>
        ) : (
          hits.map((hit) => (
            <article key={`${hit.id}-${hit.absoluteUrl}`} className="hit-card">
              <div>
                <h3>{hit.caseName}</h3>
                <p className="meta">
                  {hit.citation} · {hit.court}
                  {hit.dateFiled ? ` · ${hit.dateFiled}` : ''}
                </p>
                {hit.snippet ? <p className="snippet">{hit.snippet}</p> : null}
                <a href={hit.absoluteUrl} target="_blank" rel="noreferrer">
                  Open on CourtListener
                </a>
              </div>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={importing === hit.id}
                onClick={() => void importHit(hit)}
              >
                {importing === hit.id ? 'Importing…' : 'Import opinion text'}
              </button>
            </article>
          ))
        )}
      </div>
    </Panel>
  )
}
