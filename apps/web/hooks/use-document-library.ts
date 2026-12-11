'use client'

import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { api, type DocumentItem } from '@/lib/api'
import { SESSION_KEY } from '@/lib/workspace'

type Options = {
  token: string
  documents: DocumentItem[]
  setDocuments: Dispatch<SetStateAction<DocumentItem[]>>
  onError: (message: string) => void
  onToast: (message: string) => void
}

export function useDocumentLibrary({
  token,
  documents,
  setDocuments,
  onError,
  onToast,
}: Options) {
  const [uploadBusy, setUploadBusy] = useState(false)
  const [filter, setFilter] = useState('')
  const uploadLock = useRef(false)
  const requestEpoch = useRef(0)

  function reset() {
    requestEpoch.current++
    uploadLock.current = false
    setUploadBusy(false)
    setFilter('')
  }

  async function upload(
    files: FileList | File[],
    replace?: DocumentItem,
    onReplaced?: () => void,
  ) {
    const batch = Array.from(files)
    if (!batch.length || uploadLock.current || !token) return
    uploadLock.current = true
    const request = ++requestEpoch.current
    const isCurrent = () =>
      request === requestEpoch.current &&
      localStorage.getItem(SESSION_KEY) === token
    setUploadBusy(true)
    onError('')
    let added = 0
    let updated = 0
    const known = [...documents]
    try {
      for (const file of batch) {
        if (!isCurrent()) return
        const sameName = replace || known.find((d) => d.name === file.name)
        if (
          sameName &&
          !window.confirm(
            `Replace “${sameName.name}” with “${file.name}”? The old indexed text will no longer be searchable.`,
          )
        )
          continue
        const data = new FormData()
        data.append('file', file)
        if (sameName) data.append('replaceDocumentId', sameName.id)
        try {
          const result = await api<{ document: DocumentItem }>(
            '/api/documents',
            token,
            { method: 'POST', body: data },
          )
          if (!isCurrent()) return
          const index = known.findIndex((d) => d.id === result.document.id)
          if (index >= 0) known[index] = result.document
          else known.unshift(result.document)
          setDocuments([...known])
          if (sameName) {
            updated++
            onReplaced?.()
          } else added++
        } catch (err) {
          if (isCurrent())
            onError(err instanceof Error ? err.message : 'Upload failed.')
          break
        }
      }
      if (!isCurrent()) return
      if (added || updated)
        onToast(
          [
            added ? `${added} uploaded` : '',
            updated ? `${updated} replaced` : '',
          ]
            .filter(Boolean)
            .join(' · '),
        )
      try {
        const library = await api<{ documents: DocumentItem[] }>(
          '/api/documents',
          token,
        )
        if (isCurrent()) setDocuments(library.documents)
      } catch {
        if (isCurrent() && !added && !updated)
          onError('Could not refresh the document library. Please retry.')
      }
    } finally {
      if (isCurrent()) {
        uploadLock.current = false
        setUploadBusy(false)
      }
    }
  }

  async function loadDemo(onReplaced?: () => void) {
    try {
      const response = await fetch('/fictional-workplace-guide.txt')
      if (!response.ok) throw new Error('Could not load the sample document.')
      await upload(
        [
          new File([await response.blob()], 'fictional-workplace-guide.txt', {
            type: 'text/plain',
          }),
        ],
        undefined,
        onReplaced,
      )
    } catch (err) {
      if (localStorage.getItem(SESSION_KEY) === token)
        onError(
          err instanceof Error
            ? err.message
            : 'Could not load the sample document.',
        )
    }
  }

  async function removeDoc(
    doc: DocumentItem,
    onRemoved?: (id: string) => void,
  ) {
    if (
      uploadLock.current ||
      !window.confirm(
        `Delete “${doc.name}” and its extracted text? This cannot be undone.`,
      )
    )
      return
    try {
      await api(`/api/documents/${doc.id}`, token, { method: 'DELETE' })
      if (localStorage.getItem(SESSION_KEY) !== token) return
      setDocuments((all) => all.filter((d) => d.id !== doc.id))
      onRemoved?.(doc.id)
      onToast('Document and indexed text deleted')
    } catch (err) {
      if (localStorage.getItem(SESSION_KEY) === token)
        onError(
          err instanceof Error ? err.message : 'Could not delete document.',
        )
    }
  }

  return { uploadBusy, filter, setFilter, upload, loadDemo, removeDoc, reset }
}
