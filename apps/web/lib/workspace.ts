import type { Message, Source } from '@/lib/api'

export type WorkspaceTab = 'chat' | 'library'

export type RuntimeInfo = {
  ai: { provider: string; model: string } | null
  embeddingsConfigured: boolean
}

export type Answer = {
  answer: string
  sources: Source[]
  mode: string
  model?: string
  fallbackReason?: Message['fallbackReason']
}

export const FILE_ACCEPT = '.pdf,.docx,.txt,.md'
export const SESSION_KEY = 'virallens-token'

export const QUICK_PROMPTS = [
  'What are the main points?',
  'List any dates or deadlines.',
  'What does this say about notice periods?',
]

export const DEMO_PROMPTS = [
  'How much notice do I need for five working days off?',
  'How many hours of unused paid time off can I carry over?',
  'What is the CEO salary?',
]
