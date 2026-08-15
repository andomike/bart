import { useState } from 'react'
import type { Reading } from '../lib/types'
import { extractPdfText } from '../lib/pdf'
import { newReadingId, removeReading, upsertReading } from '../lib/storage'
import { SAMPLE_PALSGRAF } from '../lib/sampleReading'
import { EmptyState, Panel } from './Shell'

export function ReadingLibrary({
  readings,
  onChange,
}: {
  readings: Reading[]
  onChange: (next: Reading[]) => void
}) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function addReading(partial: Omit<Reading, 'id' | 'createdAt'>) {
    const reading: Reading = {
      ...partial,
      id: newReadingId(),
      createdAt: new Date().toISOString(),
    }
    onChange(upsertReading(reading))
  }

  function handlePaste() {
    setError('')
    if (!text.trim()) {
      setError('Paste the assigned reading text first.')
      return
    }
    addReading({
      title: title.trim() || 'Pasted reading',
      text: text.trim(),
      source: 'paste',
    })
    setText('')
    setTitle('')
  }

  async function handlePdf(file: File | null) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const extracted = await extractPdfText(file)
      if (!extracted.trim()) {
        setError('Could not extract text from that PDF.')
        return
      }
      addReading({
        title: title.trim() || file.name,
        text: extracted,
        source: 'pdf',
      })
      setTitle('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF extraction failed')
    } finally {
      setBusy(false)
    }
  }

  function loadSample() {
    addReading({
      title: SAMPLE_PALSGRAF.title,
      text: SAMPLE_PALSGRAF.text,
      source: 'sample',
      url: SAMPLE_PALSGRAF.url,
    })
  }

  function ingestExtensionPayload() {
    const raw = localStorage.getItem('bart.extension.capture')
    if (!raw) {
      setError(
        'No extension capture found. Use the Bart Chrome extension on your open casebook page, then click Import capture.',
      )
      return
    }
    try {
      const data = JSON.parse(raw) as { title?: string; text?: string; url?: string }
      if (!data.text?.trim()) {
        setError('Extension capture was empty.')
        return
      }
      addReading({
        title: data.title || 'Captured page',
        text: data.text.trim(),
        source: 'extension',
        url: data.url,
      })
      localStorage.removeItem('bart.extension.capture')
    } catch {
      setError('Could not parse extension capture.')
    }
  }

  return (
    <Panel
      eyebrow="Step 1"
      title="Your assigned reading"
      actions={
        <button type="button" className="btn btn--ghost" onClick={loadSample}>
          Load public-domain sample
        </button>
      }
    >
      <p className="lede">
        Paste from your online casebook, upload a PDF you already have access to, or
        import a page capture from the Bart extension (while you are logged into your
        school materials). Bart never bypasses paywalls.
      </p>

      <div className="stack">
        <label className="field">
          <span>Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Torts — Palsgraf assignment"
          />
        </label>
        <label className="field">
          <span>Reading text</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            placeholder="Paste the assigned opinion or casebook excerpt here…"
          />
        </label>
        <div className="row">
          <button type="button" className="btn" onClick={handlePaste}>
            Add pasted reading
          </button>
          <label className="btn btn--ghost file-btn">
            {busy ? 'Extracting PDF…' : 'Upload PDF'}
            <input
              type="file"
              accept="application/pdf"
              hidden
              disabled={busy}
              onChange={(e) => void handlePdf(e.target.files?.[0] ?? null)}
            />
          </label>
          <button type="button" className="btn btn--ghost" onClick={ingestExtensionPayload}>
            Import extension capture
          </button>
        </div>
        {error ? <p className="error">{error}</p> : null}
      </div>

      <div className="reading-list">
        {readings.length === 0 ? (
          <EmptyState>
            No readings yet. Add your assignment to unlock briefing and cold-call prep.
          </EmptyState>
        ) : (
          readings.map((r) => (
            <article key={r.id} className="reading-card">
              <div>
                <h3>{r.title}</h3>
                <p className="meta">
                  {r.source} · {r.text.length.toLocaleString()} chars
                  {r.url ? (
                    <>
                      {' '}
                      ·{' '}
                      <a href={r.url} target="_blank" rel="noreferrer">
                        source link
                      </a>
                    </>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => onChange(removeReading(r.id))}
              >
                Remove
              </button>
            </article>
          ))
        )}
      </div>
    </Panel>
  )
}
