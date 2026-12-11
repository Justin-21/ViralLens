import { Check, FileText, Sparkles } from 'lucide-react'

export function DocumentArt({
  variant = 'chat',
}: {
  variant?: 'auth' | 'chat'
}) {
  return (
    <div className={`document-art art-${variant}`} aria-hidden="true">
      <div className="art-orbit orbit-one" />
      <div className="art-orbit orbit-two" />
      <div className="art-spark art-spark-left">
        <Sparkles size={23} strokeWidth={1.8} />
      </div>
      <div className="art-spark art-spark-right">✦</div>
      <div className="art-page art-back">
        <div className="art-line" />
        <div className="art-line" />
        <div className="art-line short" />
      </div>
      <div className="art-page art-front">
        <div className="art-page-icon">
          <FileText size={22} />
        </div>
        <div className="art-line" />
        <div className="art-line" />
        <div className="art-line short" />
      </div>
      <div className="art-answer">
        <span className="art-answer-icon">
          <Check size={17} strokeWidth={3} />
        </span>
        <div>
          <span />
          <span />
        </div>
      </div>
      <span className="art-dot dot-one" />
      <span className="art-dot dot-two" />
    </div>
  )
}
