import { useEffect, useState } from 'react'
import { AskPanel } from './components/AskPanel'
import { CaseLookup } from './components/CaseLookup'
import { PrepWorkspace } from './components/PrepWorkspace'
import { ReadingLibrary } from './components/ReadingLibrary'
import { SettingsPanel } from './components/SettingsPanel'
import { IntegrityBanner } from './components/Shell'
import { loadReadings } from './lib/storage'
import type { Reading } from './lib/types'
import './App.css'

type Tab = 'prep' | 'ask' | 'lookup' | 'settings'

export default function App() {
  const [readings, setReadings] = useState<Reading[]>([])
  const [tab, setTab] = useState<Tab>('prep')

  useEffect(() => {
    setReadings(loadReadings())
  }, [])

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden="true" />
      <header className="hero">
        <div className="hero__inner">
          <p className="brand">Bart</p>
          <h1>Cold-call prep from your real reading.</h1>
          <p className="hero__sub">
            Capture assigned materials you already can access, brief them with citations,
            and drill Socratic questions — without invented facts.
          </p>
          <div className="hero__cta">
            <a className="btn" href="#library">
              Add reading
            </a>
            <button type="button" className="btn btn--ghost" onClick={() => setTab('lookup')}>
              Look up a real case
            </button>
          </div>
        </div>
      </header>

      <IntegrityBanner />

      <nav className="tabs" aria-label="Primary">
        {(
          [
            ['prep', 'Prep'],
            ['ask', 'Ask'],
            ['lookup', 'Case lookup'],
            ['settings', 'Settings'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'tab tab--active' : 'tab'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main className="main">
        <div id="library">
          <ReadingLibrary readings={readings} onChange={setReadings} />
        </div>
        {tab === 'prep' ? <PrepWorkspace readings={readings} /> : null}
        {tab === 'ask' ? <AskPanel readings={readings} /> : null}
        {tab === 'lookup' ? <CaseLookup onImport={setReadings} /> : null}
        {tab === 'settings' ? <SettingsPanel /> : null}
      </main>

      <footer className="footer">
        <p>
          Bart is a study aid. Verify every quote against your casebook before class. Respect
          your school’s honor code and the licenses on your course materials.
        </p>
      </footer>
    </div>
  )
}
