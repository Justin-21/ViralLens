'use client'

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type DragEvent,
} from 'react'
import { FileUp } from 'lucide-react'
import type { DocumentItem } from '@/lib/api'
import { FILE_ACCEPT } from '@/lib/workspace'

export type FilePickerHandle = {
  open: () => void
  replace: (document: DocumentItem) => void
}

export const FileInputs = forwardRef<
  FilePickerHandle,
  { onUpload: (files: File[], replace?: DocumentItem) => void }
>(function FileInputs({ onUpload }, ref) {
  const fileInput = useRef<HTMLInputElement>(null)
  const replacementInput = useRef<HTMLInputElement>(null)
  const replacementTarget = useRef<DocumentItem | null>(null)

  useImperativeHandle(
    ref,
    () => ({
      open() {
        fileInput.current?.click()
      },
      replace(document) {
        replacementTarget.current = document
        replacementInput.current?.click()
      },
    }),
    [],
  )

  return (
    <>
      <input
        ref={fileInput}
        type="file"
        accept={FILE_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files || [])
          event.currentTarget.value = ''
          if (files.length) onUpload(files)
        }}
      />
      <input
        ref={replacementInput}
        type="file"
        accept={FILE_ACCEPT}
        hidden
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files || [])
          const target = replacementTarget.current
          replacementTarget.current = null
          event.currentTarget.value = ''
          if (target && files.length) onUpload(files, target)
        }}
      />
    </>
  )
})

export function WorkspaceDropZone({
  children,
  onUpload,
}: {
  children: ReactNode
  onUpload: (files: File[]) => void
}) {
  const [dragging, setDragging] = useState(false)

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    setDragging(false)
    const files = Array.from(event.dataTransfer.files)
    if (files.length) onUpload(files)
  }

  return (
    <main
      className="workspace-shell"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        )
          setDragging(false)
      }}
      onDrop={onDrop}
    >
      {dragging && (
        <div className="drop-overlay">
          <div>
            <FileUp size={38} />
            <h2>Drop to upload</h2>
            <p>PDF, DOCX, TXT or MD</p>
          </div>
        </div>
      )}
      {children}
    </main>
  )
}
