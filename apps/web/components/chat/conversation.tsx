'use client'

import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import type { Message } from '@/lib/api'
import { ChatMessage } from './chat-message'

type ActiveCitation = { messageIndex: number; sourceId: string } | null

export function Conversation({
  messages,
  busy,
  userName,
}: {
  messages: Message[]
  busy: boolean
  userName: string
}) {
  const [citation, setCitation] = useState<ActiveCitation>(null)
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, busy])

  function toggleCitation(messageIndex: number, sourceId: string) {
    setCitation((current) =>
      current?.messageIndex === messageIndex && current.sourceId === sourceId
        ? null
        : { messageIndex, sourceId },
    )
  }

  return (
    <div
      className="conversation"
      role="log"
      aria-label="Conversation"
      aria-live="polite"
    >
      {messages.map((message, index) => (
        <ChatMessage
          key={`${index}-${message.role}`}
          message={message}
          userName={userName}
          activeSourceId={
            citation?.messageIndex === index ? citation.sourceId : null
          }
          onOpenCitation={(sourceId) =>
            setCitation({ messageIndex: index, sourceId })
          }
          onToggleCitation={(id) => toggleCitation(index, id)}
          onCloseCitation={() => setCitation(null)}
        />
      ))}
      {busy && (
        <article
          className="message-row assistant"
          aria-label="Searching documents"
        >
          <div className="message-avatar assistant">
            <Sparkles size={19} />
          </div>
          <div className="message-body">
            <div className="message-author">ViralLens</div>
            <div className="typing">
              <i />
              <i />
              <i />
              <span>Finding evidence…</span>
            </div>
          </div>
        </article>
      )}
      <div ref={endRef} className="conversation-end" aria-hidden="true" />
    </div>
  )
}
