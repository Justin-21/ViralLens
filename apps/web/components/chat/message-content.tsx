import type { Message, Source } from '@/lib/api'

export function MessageContent({
  message,
  onOpenCitation,
}: {
  message: Message
  onOpenCitation: (source: Source) => void
}) {
  return (
    <div className="message-text">
      {message.content.split(/\n/).map((line, index) => {
        if (!line) return <div className="message-gap" key={index} />
        const text = line.replace(/^> /, '').replace(/^[-*]\s+/, '• ')
        const children = text.split(/(\[\d+\])/g).map((part, partIndex) => {
          const source = /^\[(\d+)\]$/.test(part)
            ? message.sources?.find(
                (s) => s.index === Number(part.slice(1, -1)),
              )
            : undefined
          return source ? (
            <button
              key={partIndex}
              className="inline-citation"
              aria-label={`Open citation ${source.index}`}
              onClick={() => onOpenCitation(source)}
            >
              {source.index}
            </button>
          ) : (
            part
          )
        })
        return line.startsWith('> ') ? (
          <blockquote key={index}>{children}</blockquote>
        ) : (
          <p key={index}>{children}</p>
        )
      })}
    </div>
  )
}
