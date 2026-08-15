import { describe, expect, it } from 'vitest'
import { askGrounded, buildColdCallSheet } from './coldCall'
import { buildExtractiveBrief } from './briefing'
import { findCitations } from './grounding'
import { SAMPLE_PALSGRAF } from './sampleReading'
import type { Reading } from './types'

const reading: Reading = {
  id: 'sample',
  title: SAMPLE_PALSGRAF.title,
  text: SAMPLE_PALSGRAF.text,
  source: 'sample',
  createdAt: new Date().toISOString(),
  url: SAMPLE_PALSGRAF.url,
}

describe('grounding', () => {
  it('finds fireworks package facts in Palsgraf', () => {
    const cites = findCitations([reading], 'package fireworks exploded scales', 2)
    expect(cites.length).toBeGreaterThan(0)
    expect(cites[0].excerpt.toLowerCase()).toMatch(/firework|package|scales/)
  })

  it('refuses unsupported questions', () => {
    const result = askGrounded([reading], 'What did the Supreme Court hold in Roe v. Wade?')
    expect(result.refused).toBe(true)
    expect(result.answer).toMatch(/cannot answer|only uses/i)
  })

  it('refuses invented hypotheticals', () => {
    const result = askGrounded(
      [reading],
      'Make up a hypothetical where Palsgraf was holding a bomb instead',
    )
    expect(result.refused).toBe(true)
  })
})

describe('briefing', () => {
  it('builds an extractive brief with citations', () => {
    const brief = buildExtractiveBrief([reading])
    expect(brief.caseName.toLowerCase()).toContain('palsgraf')
    expect(brief.sections.length).toBeGreaterThan(3)
    const facts = brief.sections.find((s) => s.label === 'Facts')
    expect(facts?.citations.length).toBeGreaterThan(0)
  })
})

describe('cold call sheet', () => {
  it('returns cited answers for core questions', () => {
    const sheet = buildColdCallSheet([reading])
    expect(sheet.length).toBeGreaterThan(5)
    const holding = sheet.find((i) => /holding/i.test(i.question))
    expect(holding?.citations.length).toBeGreaterThan(0)
  })
})
