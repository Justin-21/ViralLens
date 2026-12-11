import type { Message } from '@/lib/api'
import { ChatWelcome } from './chat-welcome'
import { Conversation } from './conversation'
import { ChatComposer, type ComposerProps } from './chat-composer'

type Props = {
  messages: Message[]
  userName: string
  composer: ComposerProps
  onQuickAsk: (question: string) => void
  onLoadDemo: () => void
}

export function ChatPanel({
  messages,
  userName,
  composer,
  onQuickAsk,
  onLoadDemo,
}: Props) {
  const { scope, busy, ready, uploadBusy, onUpload } = composer
  const sampleInScope = scope.documents.some(
    (d) =>
      d.name === 'fictional-workplace-guide.txt' &&
      (!scope.restricted || scope.selected.includes(d.id)),
  )
  return (
    <section className="chat-page">
      <div
        className={`chat-content ${messages.length ? 'chat-content-active' : ''}`}
      >
        {messages.length ? (
          <Conversation messages={messages} busy={busy} userName={userName} />
        ) : (
          <ChatWelcome
            hasDocuments={scope.documents.length > 0}
            sampleInScope={sampleInScope}
            ready={ready}
            busy={busy}
            uploadBusy={uploadBusy}
            onAsk={onQuickAsk}
            onUpload={onUpload}
            onLoadDemo={onLoadDemo}
          />
        )}
      </div>
      <ChatComposer {...composer} />
    </section>
  )
}
