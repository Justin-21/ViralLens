// Vercel production uses the deployed API; local development stays local.
const defaultApi = process.env.NODE_ENV === 'production'
  ? 'https://virallens-585z.onrender.com'
  : 'http://localhost:4000'

export const API = (process.env.NEXT_PUBLIC_API_URL?.trim() || defaultApi).replace(/\/+$/, '')
export type User = { id: string; name: string; email: string }
export type DocumentItem = {
  id: string
  name: string
  mime_type: string
  size: number
  page_count: number | null
  chunk_count: number
  created_at: string
}
export type Source = {
  id: string
  documentId: string
  documentName: string
  page: number | null
  excerpt: string
  index: number
}
export type Message = {
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  mode?: string
  model?: string
  fallbackReason?: 'no_relevant_passages' | 'model_not_configured' | 'model_unavailable' | 'citations_unverified'
}
export async function api<T>(
  endpoint: string,
  token?: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData))
    headers.set('Content-Type', 'application/json')
  const response = await fetch(`${API}${endpoint}`, { ...options, headers })
  const data = await response.json().catch(() => ({}))
  if (!response.ok)
    throw new Error(data.error || `Request failed (${response.status})`)
  return data as T
}
export function formatSize(size: number) {
  return size < 1024 * 1024
    ? `${Math.max(1, Math.round(size / 1024))} KB`
    : `${(size / 1024 / 1024).toFixed(1)} MB`
}
