import { BookOpen } from 'lucide-react'

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand ${light ? 'brand-light' : ''}`}>
      <span className="brand-mark">
        <BookOpen size={21} strokeWidth={2.1} />
      </span>
      <span>
        viral<span className="brand-lens">lens</span>
        <span className="brand-period">.</span>
      </span>
    </div>
  )
}
