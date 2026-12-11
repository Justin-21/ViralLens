'use client'

import { useRef, useState } from 'react'
import { api, type DocumentItem, type Message } from '@/lib/api'
import { type Answer, SESSION_KEY } from '@/lib/workspace'

type Options = {
  token: string
  documents: DocumentItem[]
  uploadBusy: boolean
  onError: (message: string) => void
}

export function useChat({ token, documents, uploadBusy, onError }: Options) {
  const [messages, setMessages] = useState<Message[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [scopeRestricted, setScopeRestricted] = useState(false)
  const requestEpoch = useRef(0)
  const requestLock = useRef(false)
  const questionRef = useRef<HTMLTextAreaElement>(null)

  function invalidate() {
    requestEpoch.current++
    requestLock.current = false
    setBusy(false)
    setMessages([])
  }

  function reset() {
    invalidate()
    setSelected([])
    setScopeRestricted(false)
    setQuestion('')
  }

  function selectAll() {
    setSelected([])
    setScopeRestricted(false)
  }

  function toggleDocument(id: string) {
    setScopeRestricted(true)
    setSelected((ids) =>
      ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
    )
  }

  function selectDocument(id: string) {
    setScopeRestricted(true)
    setSelected([id])
  }

  function removeDocument(id: string) {
    invalidate()
    setSelected((ids) => ids.filter((value) => value !== id))
  }

  async function ask(value = question) {
    const clean = value.trim()
    if (!clean || requestLock.current || uploadBusy || !token) return
    if (scopeRestricted && !selected.length) {
      onError(
        'Choose at least one document, or explicitly select All documents.',
      )
      return
    }
    if (!documents.length) {
      onError('Add a document to your library before asking a question.')
      return
    }
    requestLock.current = true
    onError('')
    setQuestion('')
    setMessages((items) => [...items, { role: 'user', content: clean }])
    setBusy(true)
    const epoch = ++requestEpoch.current
    const isCurrent = () =>
      epoch === requestEpoch.current &&
      localStorage.getItem(SESSION_KEY) === token
    try {
      const result = await api<Answer>('/api/chat', token, {
        method: 'POST',
        body: JSON.stringify({
          question: clean,
          ...(scopeRestricted ? { documentIds: selected } : {}),
        }),
      })
      if (!isCurrent()) return
      setMessages((items) => [
        ...items,
        {
          role: 'assistant',
          content: result.answer,
          sources: result.sources,
          mode: result.mode,
          model: result.model,
          fallbackReason: result.fallbackReason,
        },
      ])
    } catch (err) {
      if (!isCurrent()) return
      setMessages((items) => [
        ...items,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Something went wrong.',
        },
      ])
    } finally {
      if (isCurrent()) {
        requestLock.current = false
        setBusy(false)
        questionRef.current?.focus()
      }
    }
  }

  const ready =
    documents.length > 0 && (!scopeRestricted || selected.length > 0)

  return {
    messages,
    question,
    setQuestion,
    busy,
    selected,
    scopeRestricted,
    ready,
    questionRef,
    ask,
    reset,
    invalidate,
    selectAll,
    toggleDocument,
    selectDocument,
    removeDocument,
  }
}
