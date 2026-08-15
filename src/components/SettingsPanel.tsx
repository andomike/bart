import { useState } from 'react'
import { getSettings, saveSettings } from '../lib/ai'
import { Panel } from './Shell'

export function SettingsPanel() {
  const initial = getSettings()
  const [apiKey, setApiKey] = useState(initial.openaiApiKey)
  const [model, setModel] = useState(initial.openaiModel)
  const [saved, setSaved] = useState(false)

  function save() {
    saveSettings({ openaiApiKey: apiKey.trim(), openaiModel: model.trim() || 'gpt-4o-mini' })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1500)
  }

  return (
    <Panel eyebrow="Optional" title="Settings">
      <p className="lede">
        Extractive mode works with no API key. Add an OpenAI key only if you want
        polished wording — prompts still forbid invention and require quotes from your
        sources. The key stays in your browser’s localStorage.
      </p>
      <div className="stack">
        <label className="field">
          <span>OpenAI API key</span>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-…"
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span>Model</span>
          <input value={model} onChange={(e) => setModel(e.target.value)} />
        </label>
        <button type="button" className="btn" onClick={save}>
          {saved ? 'Saved' : 'Save settings'}
        </button>
      </div>
    </Panel>
  )
}
