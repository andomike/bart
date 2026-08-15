import { useState, type FormEvent } from 'react'
import type { AskResult, Reading } from '../lib/types'
import { askWithOptionalAi } from '../lib/ai'
import { EmptyState, Panel } from './Shell'

export function AskPanel({ readings }: { readings: Reading[] }) {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState<AskResult | null>(null)
  const [mode, setMode] = useState<'extractive' | 'ai' | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const out = await askWithOptionalAi(readings, question)
      setResult(out.result)
      setMode(out.mode)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel eyebrow="Drill" title="Ask Bart (cited answers only)">
      <form className="stack" onSubmit={(e) => void submit(e)}>
        <label className="field">
          <span>Question about your reading</span>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. What does Cardozo say about duty and risk?"
          />
        </label>
        <button type="submit" className="btn" disabled={busy || !question.trim()}>
          {busy ? 'Searching sources…' : 'Ask with citations'}
        </button>
      </form>

      {!result ? (
        <EmptyState>
          Answers must be supported by your loaded reading. Requests to invent hypos are refused.
        </EmptyState>
      ) : (
        <div className={`answer ${result.refused ? 'answer--refused' : ''}`}>
          {mode ? <p className="meta">Mode: {mode}</p> : null}
          <pre className="quote-block">{result.answer}</pre>
          {result.citations.length ? (
            <ul className="cite-list">
              {result.citations.map((c, i) => (
                <li key={`${c.sourceId}-${i}`}>
                  <span className="cite-tag">{c.sourceTitle}</span>
                  <span className="cite-excerpt">“{c.excerpt.slice(0, 160)}…”</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </Panel>
  )
}
