import {
  ArrowRight,
  BookOpen,
  Clock3,
  FileUp,
  MessageCircle,
  Quote,
  Sparkles,
} from 'lucide-react'
import { DEMO_PROMPTS, QUICK_PROMPTS } from '@/lib/workspace'

type Props = {
  hasDocuments: boolean
  sampleInScope: boolean
  ready: boolean
  busy: boolean
  uploadBusy: boolean
  onAsk: (question: string) => void
  onUpload: () => void
  onLoadDemo: () => void
}

const promptIcons = [MessageCircle, Quote, Clock3]

export function ChatWelcome({
  hasDocuments,
  sampleInScope,
  ready,
  busy,
  uploadBusy,
  onAsk,
  onUpload,
  onLoadDemo,
}: Props) {
  const prompts = sampleInScope ? DEMO_PROMPTS : QUICK_PROMPTS
  return (
    <div className="welcome-block">
      <span className="welcome-mark" aria-hidden="true">
        <BookOpen size={24} strokeWidth={1.5} />
      </span>
      <h1>
        {hasDocuments
          ? 'What would you like to explore?'
          : 'Your documents, understood.'}
      </h1>
      <p>
        {hasDocuments
          ? 'Ask a question. Get an answer backed by your files.'
          : 'Upload a file or try a sample to explore what’s inside.'}
      </p>
      {hasDocuments ? (
        <>
          <p className="prompt-section-label">Try asking</p>
          <div className="quick-prompts">
            {prompts.map((question, index) => {
              const Icon = promptIcons[index]!
              return (
                <button
                  key={question}
                  disabled={busy || uploadBusy || !ready}
                  onClick={() => onAsk(question)}
                >
                  <span className="prompt-icon">
                    <Icon size={19} />
                  </span>
                  <span>{question}</span>
                  <ArrowRight className="prompt-arrow" size={16} />
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <div className="first-upload">
          <button
            className="button primary first-upload-button"
            disabled={uploadBusy}
            onClick={onUpload}
          >
            <FileUp size={19} />
            {uploadBusy ? 'Reading your file…' : 'Upload a document'}
          </button>
          <span>PDF, DOCX, TXT, MD · 20 MB max</span>
          <button
            className="demo-document-button"
            disabled={uploadBusy}
            onClick={onLoadDemo}
          >
            <Sparkles size={17} /> Try a fictional sample document{' '}
            <ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  )
}
