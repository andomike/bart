import { useState } from 'react'
import { getSettings, saveSettings } from '../lib/ai'
import { Panel } from './Shell'

export function SettingsPanel() {
  const initial = getSettings()
  const [apiKey, setApiKey] = useState(initial.openaiApiKey)
  const [model, setModel] = useState(initial.openaiModel)
  const [clToken, setClToken] = useState(initial.courtListenerToken)
  const [saved, setSaved] = useState(false)

  function save() {
    saveSettings({
      openaiApiKey: apiKey.trim(),
      openaiModel: model.trim() || 'gpt-4o-mini',
      courtListenerToken: clToken.trim(),
    })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1500)
  }

  return (
    <Panel eyebrow="Optional" title="Settings">
      <p className="lede">
        Extractive mode works with no API keys. Keys stay in your browser’s localStorage only.
      </p>
      <div className="stack">
        <label className="field">
          <span>OpenAI API key (optional — polished wording; still excerpt-grounded)</span>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-…"
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span>OpenAI model</span>
          <input value={model} onChange={(e) => setModel(e.target.value)} />
        </label>
        <label className="field">
          <span>
            CourtListener API token (optional — free at courtlistener.com; enables full opinion
            import)
          </span>
          <input
            type="password"
            value={clToken}
            onChange={(e) => setClToken(e.target.value)}
            placeholder="Token …"
            autoComplete="off"
          />
        </label>
        <button type="button" className="btn" onClick={save}>
          {saved ? 'Saved' : 'Save settings'}
        </button>
      </div>
    </Panel>
  )
}
