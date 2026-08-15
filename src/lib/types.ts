export type ReadingSource =
  | 'paste'
  | 'pdf'
  | 'extension'
  | 'sample'
  | 'courtlistener'

export interface Citation {
  excerpt: string
  sourceId: string
  sourceTitle: string
  startIndex: number
  endIndex: number
}

export interface Reading {
  id: string
  title: string
  text: string
  source: ReadingSource
  createdAt: string
  url?: string
}

export interface BriefSection {
  label: string
  content: string
  citations: Citation[]
}

export interface CaseBrief {
  caseName: string
  sections: BriefSection[]
  warnings: string[]
}

export interface ColdCallItem {
  question: string
  answer: string
  citations: Citation[]
  confidence: 'high' | 'medium' | 'low'
}

export interface AskResult {
  answer: string
  citations: Citation[]
  refused: boolean
  refusalReason?: string
}

export interface PublicCaseHit {
  id: number
  caseName: string
  citation: string
  court: string
  dateFiled: string
  absoluteUrl: string
  snippet: string
  /** Real opinion snippets returned by CourtListener search (no auth required). */
  opinionSnippets: string[]
}

export interface Settings {
  openaiApiKey: string
  openaiModel: string
  courtListenerToken: string
}
