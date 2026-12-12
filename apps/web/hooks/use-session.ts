'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  api,
  ApiError,
  SESSION_REQUEST_TIMEOUT_MS,
  type DocumentItem,
  type SignInResult,
  type User,
} from '@/lib/api'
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

  const loadSession = useCallback(
    async (saved: string, knownUser?: User) => {
      const request = ++epoch.current
      const isCurrent = () =>
        request === epoch.current && localStorage.getItem(SESSION_KEY) === saved
      const options = {
        signal: AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS),
      }
      setLoading(true)
      setSessionError('')
      try {
        const [profile, library] = await Promise.all([
          knownUser
            ? { user: knownUser }
            : api<{ user: User }>('/api/auth/me', saved, options),
          api<{ documents: DocumentItem[] }>('/api/documents', saved, options),
        ])
        if (!isCurrent()) return
        setToken(saved)
        setUser(profile.user)
        setDocuments(library.documents)
      } catch (err) {
        if (!isCurrent()) return
        if (
          err instanceof ApiError &&
          (err.status === 401 || err.status === 403)
        )
          clearSession()
        else
          setSessionError('Could not load your library. Retry the connection.')
      } finally {
        if (request === epoch.current) setLoading(false)
      }
    },
    [clearSession],
  )

  const restoreSession = useCallback(async () => {
    const healthRequest = ++healthEpoch.current
    void api<RuntimeInfo>('/api/health', undefined, {
      signal: AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS),
    })
      .then((info) => {
        if (healthRequest === healthEpoch.current) setRuntimeInfo(info)
      })
      .catch(() => {
        if (healthRequest === healthEpoch.current) setRuntimeInfo(null)
      })

    const saved = localStorage.getItem(SESSION_KEY)
    if (saved) await loadSession(saved)
    else clearSession()
  }, [clearSession, loadSession])

  useEffect(() => {
    void restoreSession()
    return () => {
      epoch.current++
      healthEpoch.current++
    }
  }, [restoreSession])

  function acceptLogin(result: SignInResult) {
    localStorage.setItem(SESSION_KEY, result.token)
    if (result.documents === undefined) {
      // Support older API deployments that return only the user and token.
      void loadSession(result.token, result.user)
      return
    }

    epoch.current++
    setToken(result.token)
    setUser(result.user)
    setDocuments(result.documents)
    setSessionError('')
    setLoading(false)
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
