import { Sparkles } from 'lucide-react'
import type { Message } from '@/lib/api'
import { initials } from '@/lib/format'
import { AnswerStatus } from './answer-status'
import { MessageContent } from './message-content'
import { SourceList } from './source-list'

type Props = {
  message: Message
  userName: string
  activeSourceId: string | null
  onOpenCitation: (id: string) => void
  onToggleCitation: (id: string) => void
  onCloseCitation: () => void
}

export function ChatMessage({
  message,
  userName,
  activeSourceId,
  onOpenCitation,
  onToggleCitation,
  onCloseCitation,
}: Props) {
  return (
    <article className={`message-row ${message.role}`}>
      <div className={`message-avatar ${message.role}`}>
        {message.role === 'assistant' ? (
          <Sparkles size={19} />
        ) : (
          initials(userName)
        )}
      </div>
      <div className="message-body">
        <div className="message-author">
          {message.role === 'assistant' ? 'ViralLens' : 'You'}
          <AnswerStatus message={message} />
        </div>
        <MessageContent
          message={message}
          onOpenCitation={(source) => onOpenCitation(source.id)}
        />
        <SourceList
          sources={message.sources || []}
          activeSourceId={activeSourceId}
          onToggle={onToggleCitation}
          onClose={onCloseCitation}
        />
      </div>
    </article>
  )
}
