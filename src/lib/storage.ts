import type { Reading } from './types'

const KEY = 'bart.readings'

export function loadReadings(): Reading[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Reading[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveReadings(readings: Reading[]): void {
  localStorage.setItem(KEY, JSON.stringify(readings))
}

export function upsertReading(reading: Reading): Reading[] {
  const current = loadReadings()
  const idx = current.findIndex((r) => r.id === reading.id)
  if (idx >= 0) current[idx] = reading
  else current.unshift(reading)
  saveReadings(current)
  return current
}

export function removeReading(id: string): Reading[] {
  const next = loadReadings().filter((r) => r.id !== id)
  saveReadings(next)
  return next
}

export function newReadingId(): string {
  return `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}
