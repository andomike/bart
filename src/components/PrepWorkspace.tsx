import { useState } from 'react'
import type { CaseBrief, ColdCallItem, Reading } from '../lib/types'
import { briefWithOptionalAi, coldCallSheet } from '../lib/ai'
import { EmptyState, Panel } from './Shell'

export function PrepWorkspace({ readings }: { readings: Reading[] }) {
  const [brief, setBrief] = useState<CaseBrief | null>(null)
  const [sheet, setSheet] = useState<ColdCallItem[] | null>(null)
  const [mode, setMode] = useState<'extractive' | 'ai' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function runBrief() {
    setBusy(true)
    setError('')
    try {
      const result = await briefWithOptionalAi(readings)
      setBrief(result.brief)
      setMode(result.mode)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Brief failed')
    } finally {
      setBusy(false)
    }
  }

  function runColdCall() {
    setSheet(coldCallSheet(readings))
  }

  return (
    <div className="prep-grid">
      <Panel
        eyebrow="Step 2"
        title="Case brief"
        actions={
          <button type="button" className="btn" disabled={!readings.length || busy} onClick={() => void runBrief()}>
            {busy ? 'Briefing…' : 'Build grounded brief'}
          </button>
        }
      >
        {!readings.length ? (
          <EmptyState>Add reading first.</EmptyState>
        ) : !brief ? (
          <EmptyState>
            Build a brief that quotes only your sources. Optional OpenAI key (Settings)
            improves phrasing; extractive mode always works offline.
          </EmptyState>
        ) : (
          <div className="stack">
            {mode ? <p className="meta">Mode: {mode}</p> : null}
            <h3 className="case-name">{brief.caseName}</h3>
            {brief.warnings.map((w) => (
              <p key={w} className="warn">
                {w}
              </p>
            ))}
            {brief.sections.map((s) => (
              <article key={s.label} className="brief-section">
                <h4>{s.label}</h4>
                <pre className="quote-block">{s.content}</pre>
                {s.citations.length ? (
                  <ul className="cite-list">
                    {s.citations.map((c, i) => (
                      <li key={`${c.sourceId}-${i}`}>
                        <span className="cite-tag">{c.sourceTitle}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        )}
        {error ? <p className="error">{error}</p> : null}
      </Panel>

      <Panel
        eyebrow="Step 3"
        title="Cold-call sheet"
        actions={
          <button type="button" className="btn" disabled={!readings.length} onClick={runColdCall}>
            Generate Q&amp;A
          </button>
        }
      >
        {!sheet ? (
          <EmptyState>
            Generate likely Socratic questions with answers cited to your reading. Unsupported
            questions are refused — never filled with fiction.
          </EmptyState>
        ) : (
          <div className="stack">
            {sheet.map((item) => (
              <article key={item.question} className="qa-card">
                <div className="qa-card__top">
                  <h4>{item.question}</h4>
                  <span className={`pill pill--${item.confidence}`}>{item.confidence}</span>
                </div>
                <pre className="quote-block">{item.answer}</pre>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </div>
  )
}
