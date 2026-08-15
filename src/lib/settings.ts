import type { Settings } from './types'

const DEFAULTS: Settings = {
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
  courtListenerToken: '',
}

export function getSettings(): Settings {
  try {
    const raw = localStorage.getItem('bart.settings')
    if (!raw) return { ...DEFAULTS }
    return { ...DEFAULTS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem('bart.settings', JSON.stringify(settings))
}
