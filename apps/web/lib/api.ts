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
  updated_at?: string
  revision?: string
}
export type SignInResult = {
  token: string
  user: User
  documents?: DocumentItem[]
}

export const SESSION_REQUEST_TIMEOUT_MS = 45_000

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
export class ApiError extends Error {
  constructor(message: string, public readonly status: number) { super(message); this.name = 'ApiError' }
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
  const response = await fetch(`${API}${endpoint}`, { cache: 'no-store', ...options, headers })
  const data = await response.json().catch(() => null)
  if (!response.ok)
    throw new ApiError(typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`, response.status)
  if (data === null || typeof data !== 'object') throw new ApiError('The server returned an unexpected response. Please retry.', 502)
  return data as T
}
export function formatSize(size: number) {
  return size < 1024 * 1024
    ? `${Math.max(1, Math.round(size / 1024))} KB`
    : `${(size / 1024 / 1024).toFixed(1)} MB`
}
