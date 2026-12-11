'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError, type DocumentItem, type User } from '@/lib/api'
import { SESSION_KEY, type RuntimeInfo } from '@/lib/workspace'

export function useSession() {
  const [token, setToken] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [runtimeInfo, setRuntimeInfo] = useState<RuntimeInfo | null>(null)
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const epoch = useRef(0)
  const healthEpoch = useRef(0)

  const clearSession = useCallback(() => {
    epoch.current++
    localStorage.removeItem(SESSION_KEY)
    setToken('')
    setUser(null)
    setDocuments([])
    setSessionError('')
    setLoading(false)
  }, [])

  const restoreSession = useCallback(async () => {
    const request = ++epoch.current
    setLoading(true)
    setSessionError('')
    void api<RuntimeInfo>('/api/health')
      .then((info) => {
        if (request === epoch.current) setRuntimeInfo(info)
      })
      .catch(() => {
        if (request === epoch.current) setRuntimeInfo(null)
      })
    const saved = localStorage.getItem(SESSION_KEY)
    if (!saved) {
      setLoading(false)
      return
    }
    try {
      const profile = await api<{ user: User }>('/api/auth/me', saved)
      const library = await api<{ documents: DocumentItem[] }>(
        '/api/documents',
        saved,
      )
      if (
        request !== epoch.current ||
        localStorage.getItem(SESSION_KEY) !== saved
      )
        return
      setToken(saved)
      setUser(profile.user)
      setDocuments(library.documents)
    } catch (err) {
      if (request !== epoch.current) return
      if (err instanceof ApiError && (err.status === 401 || err.status === 403))
        clearSession()
      else
        setSessionError(
          'The server is waking up or temporarily unavailable. Retry to restore your session.',
        )
    } finally {
      if (request === epoch.current) setLoading(false)
    }
  }, [clearSession])

  useEffect(() => {
    void restoreSession()
    return () => {
      epoch.current++
    }
  }, [restoreSession])

  function acceptLogin(value: string, nextUser: User) {
    const request = ++epoch.current
    localStorage.setItem(SESSION_KEY, value)
    setToken(value)
    setUser(nextUser)
    setDocuments([])
    setSessionError('')
    setLoading(true)
    void api<{ documents: DocumentItem[] }>('/api/documents', value)
      .then((r) => {
        if (
          request === epoch.current &&
          localStorage.getItem(SESSION_KEY) === value
        )
          setDocuments(r.documents)
      })
      .catch(() => {
        if (
          request === epoch.current &&
          localStorage.getItem(SESSION_KEY) === value
        )
          setSessionError('Could not load your library. Retry the connection.')
      })
  }

  function logout() {
    const sessionToken = token || localStorage.getItem(SESSION_KEY)
    if (sessionToken)
      void api('/api/auth/logout', sessionToken, { method: 'POST' }).catch(
        () => undefined,
      )
    clearSession()
  }

  return {
    token,
    user,
    loading,
    sessionError,
    runtimeInfo,
    documents,
    setDocuments,
    restoreSession,
    acceptLogin,
    logout,
  }
}
