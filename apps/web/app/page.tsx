'use client'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react'
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  FileText,
  Files,
  FileUp,
  Eye,
  EyeOff,
  LogOut,
  MessageSquareText,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Paperclip,
  Quote,
  Clock3,
  MessageCircle,
  FolderOpen,
  Menu,
  X,
} from 'lucide-react'
import {
  api,
  formatSize,
  type DocumentItem,
  type Message,
  type Source,
  type User,
} from '@/lib/api'

type Answer = { answer: string; sources: Source[]; mode: string; model?: string; fallbackReason?: Message['fallbackReason'] }
type RuntimeInfo = {
  ai: { provider: string; model: string } | null
  embeddingsConfigured: boolean
}
const quickPrompts = [
  'What are the main points?',
  'List any dates or deadlines.',
  'What does this say about notice periods?',
]

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}
function timeAgo(date: string) {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
  return days < 1
    ? 'Added today'
    : days === 1
      ? 'Added yesterday'
      : `Added ${days} days ago`
}
function AuthScreen({
  onLogin,
}: {
  onLogin: (token: string, user: User) => void
}) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await api<{ token: string; user: User }>(
        `/api/auth/${mode === 'signup' ? 'register' : 'login'}`,
        undefined,
        {
          method: 'POST',
          body: JSON.stringify(
            mode === 'signup' ? { name, email, password } : { email, password },
          ),
        },
      )
      onLogin(result.token, result.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth-shell">
      <section className="auth-story">
        <Brand light />
        <div className="auth-story-center">
          <DocumentArt variant="auth" />
          <span className="eyebrow">YOUR KNOWLEDGE, SIMPLIFIED</span>
          <h1>Find clarity.<br /><em>One page at a time.</em></h1>
          <p>Ask your documents. Get answers you can trace back to their source.</p>
        </div>
        <div className="story-foot"><ShieldCheck size={16} /> Account-scoped document library</div>
      </section>
      <section className="auth-side">
        <div className="auth-mobile-brand"><Brand /></div>
        <div className="auth-form-wrap">
          <div className="auth-heading">
            <span className="small-icon"><Sparkles size={21} /></span>
            <h2>{mode === 'signup' ? 'Make yourself at home.' : 'Welcome back.'}</h2>
            <p>{mode === 'signup' ? 'Create your free workspace.' : 'Sign in to your workspace.'}</p>
          </div>
          <form className="auth-form" onSubmit={submit}>
            {mode === 'signup' && <label>Full name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Alex Morgan" required minLength={2} /></label>}
            <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
            <label>Password<span className="password-field">
              <input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'At least 10 characters' : 'Your password'} required minLength={mode === 'signup' ? 10 : 1} />
              <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
            </span></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button primary auth-submit" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Create account' : 'Sign in'}<ArrowRight size={18} /></button>
          </form>
          <div className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to ViralLens?'} <button onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError('') }}>{mode === 'signup' ? 'Sign in' : 'Create an account'}</button></div>
          <p className="privacy-note"><ShieldCheck size={15} /> Your files are scoped to your account.</p>
        </div>
        <span className="auth-footer">Made for curious minds.</span>
      </section>
    </main>
  )
}

function Brand({ light = false }: { light?: boolean }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}><span className="brand-mark"><BookOpen size={21} strokeWidth={2.1} /></span><span>viral<span className="brand-lens">lens</span><span className="brand-period">.</span></span></div>
}

function DocumentArt({ variant = 'chat' }: { variant?: 'auth' | 'chat' }) {
  return <div className={`document-art art-${variant}`} aria-hidden="true">
    <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
    <div className="art-spark art-spark-left"><Sparkles size={23} strokeWidth={1.8}/></div>
    <div className="art-spark art-spark-right">✦</div>
    <div className="art-page art-back"><div className="art-line"/><div className="art-line"/><div className="art-line short"/></div>
    <div className="art-page art-front"><div className="art-page-icon"><FileText size={22}/></div><div className="art-line"/><div className="art-line"/><div className="art-line short"/></div>
    <div className="art-answer"><span className="art-answer-icon"><Check size={17} strokeWidth={3}/></span><div><span/><span/></div></div>
    <span className="art-dot dot-one"/><span className="art-dot dot-two"/>
  </div>
}

function fallbackLabel(message: Message) {
  if (message.mode !== 'local') return message.model ? 'AI answer' : ''
  if (message.fallbackReason === 'no_relevant_passages') return 'No evidence'
  if (message.sources?.length) return 'Local answer'
  if (message.fallbackReason === 'model_unavailable') return 'AI unavailable'
  if (message.fallbackReason === 'citations_unverified') return 'Unverified'
  return 'Local search'
}

function fallbackTitle(message: Message) {
  if (message.fallbackReason === 'model_unavailable') return 'The answer model was unavailable. Local evidence is shown only when verified.'
  if (message.fallbackReason === 'citations_unverified') return 'Generated citations could not be verified.'
  if (message.fallbackReason === 'model_not_configured') return 'No answer model is configured.'
  if (message.fallbackReason === 'no_relevant_passages') return 'No supporting evidence found in the selected files.'
  return message.model || 'Retrieved evidence'
}

function SourceCard({
  source,
  selected,
  onClick,
}: {
  source: Source
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <button
      className={`source-card ${selected ? 'source-selected' : ''}`}
      onClick={onClick}
      aria-expanded={Boolean(selected)}
    >
      <span className="source-number">{source.index}</span>
      <span className="source-copy"><b>{source.documentName}</b><small>{source.page ? `Page ${source.page}` : 'Text excerpt'}</small></span>
      <ChevronDown className={selected ? 'chevron-open' : ''} size={16} />

    </button>
  )
}
function App() {
  const [token, setToken] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [runtimeInfo, setRuntimeInfo] = useState<RuntimeInfo | null>(null)
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploadBusy, setUploadBusy] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [dragging, setDragging] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [scopeOpen, setScopeOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [scopeRestricted, setScopeRestricted] = useState(false)
  const requestEpoch = useRef(0)
  const [activeTab, setActiveTab] = useState<'chat' | 'library'>('chat')
  const [activeSource, setActiveSource] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const chatEnd = useRef<HTMLDivElement>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    api<RuntimeInfo>('/api/health')
      .then(setRuntimeInfo)
      .catch(() => setRuntimeInfo(null))
    const saved = localStorage.getItem('virallens-token')
    if (!saved) {
      setLoading(false)
      return
    }
    setToken(saved)
    api<{ user: User }>('/api/auth/me', saved)
      .then((r) => {
        setUser(r.user)
        return api<{ documents: DocumentItem[] }>('/api/documents', saved)
      })
      .then((r) => setDocuments(r.documents))
      .catch(() => {
        localStorage.removeItem('virallens-token')
        setToken('')
        setUser(null)
        setDocuments([])
      })
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, busy])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])
  const visibleDocs = useMemo(
    () =>
      documents.filter((d) =>
        d.name.toLowerCase().includes(filter.toLowerCase()),
      ),
    [documents, filter],
  )
  function acceptLogin(value: string, nextUser: User) {
    localStorage.setItem('virallens-token', value)
    setToken(value)
    setUser(nextUser)
    api<{ documents: DocumentItem[] }>('/api/documents', value)
      .then((r) => { if (localStorage.getItem('virallens-token') === value) setDocuments(r.documents) })
      .catch(() => undefined)
  }
  function logout() {
    void api('/api/auth/logout', token, { method: 'POST' }).catch(() => undefined)
    localStorage.removeItem('virallens-token')
    requestEpoch.current++
    setBusy(false)
    setUploadBusy(false)
    setSelected([])
    setScopeRestricted(false)
    setActiveSource(null)
    setQuestion('')
    setScopeOpen(false)
    setNavOpen(false)
    setToken('')
    setUser(null)
    setDocuments([])
    setMessages([])
  }
  function startNewChat() {
    requestEpoch.current++
    setBusy(false)
    setScopeOpen(false)
    setNavOpen(false)
    setActiveTab('chat')
    setMessages([])
    setSelected([])
    setScopeRestricted(false)
    setQuestion('')
    setActiveSource(null)
    setError('')
  }
  async function upload(files: FileList | File[]) {
    const batch = Array.from(files)
    if (!batch.length || uploadBusy) return
    setUploadBusy(true)
    setError('')
    let added = 0
    for (const file of batch) {
      const data = new FormData()
      data.append('file', file)
      try {
        await api<{ document: DocumentItem }>('/api/documents', token, {
          method: 'POST',
          body: data,
        })
        added++
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed.')
        break
      }
    }
    try {
      const r = await api<{ documents: DocumentItem[] }>(
        '/api/documents',
        token,
      )
      if (localStorage.getItem('virallens-token') !== token) return
      setDocuments(r.documents)
      if (added)
        setToast(
          `${added} ${added === 1 ? 'document' : 'documents'} ready to explore`,
        )
    } catch { setError('Could not refresh the document library. Please reload.') }
    setUploadBusy(false)
    if (fileInput.current) fileInput.current.value = ''
  }
  async function loadDemo() {
    try {
      const response = await fetch('/fictional-workplace-guide.txt')
      if (!response.ok) throw new Error('Could not load the sample document.')
      await upload([new File([await response.blob()], 'fictional-workplace-guide.txt', { type: 'text/plain' })])
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load the sample document.') }
  }
  async function removeDoc(doc: DocumentItem) {
    if (
      !window.confirm(
        `Delete “${doc.name}” and its extracted text? This cannot be undone.`,
      )
    )
      return
    try {
      await api(`/api/documents/${doc.id}`, token, { method: 'DELETE' })
      if (localStorage.getItem('virallens-token') !== token) return
      setDocuments((all) => all.filter((d) => d.id !== doc.id))
      setSelected((ids) => ids.filter((id) => id !== doc.id))
      setToast('Document and indexed text deleted')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete document.',
      )
    }
  }
  async function ask(value = question) {
    const clean = value.trim()
    if (!clean || busy) return
    if (scopeRestricted && !selected.length) {
      setError('Choose at least one document, or explicitly select All documents.')
      return
    }
    if (!documents.length) {
      setError('Add a document to your library before asking a question.')
      return
    }
    setError('')
    setQuestion('')
    setMessages((m) => [...m, { role: 'user', content: clean }])
    setBusy(true)
    const epoch = ++requestEpoch.current
    try {
      const result = await api<Answer>('/api/chat', token, {
        method: 'POST',
        body: JSON.stringify({
          question: clean,
          ...(scopeRestricted ? { documentIds: selected } : {}),
        }),
      })
      if (epoch !== requestEpoch.current) return
      setMessages((m) => [
        ...m,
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
      if (epoch !== requestEpoch.current) return
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Something went wrong.',
        },
      ])
    } finally {
      if (epoch === requestEpoch.current) {
        setBusy(false)
        questionRef.current?.focus()
      }
    }
  }
  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void ask()
    }
  }
  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    if (e.dataTransfer.files.length) void upload(e.dataTransfer.files)
  }
  if (loading)
    return (
      <div className="loading-screen">
        <span className="brand-mark inline-flex items-center justify-center">
          <BookOpen size={20} />
        </span>
        <span>Finding your library…</span>
      </div>
    )
  if (!token || !user) return <AuthScreen onLogin={acceptLogin} />
  const totalSize = documents.reduce((sum, d) => sum + d.size, 0)
  const openLibrary = () => { setActiveTab('library'); setNavOpen(false) }
  const openChat = () => { setActiveTab('chat'); setNavOpen(false) }
  const chooseDocument = (id: string) => {
    setScopeRestricted(true); setSelected([id]); setScopeOpen(false); openChat()
    setTimeout(() => questionRef.current?.focus(), 0)
  }
  const sampleInScope = documents.some(d => d.name === 'fictional-workplace-guide.txt' && (!scopeRestricted || selected.includes(d.id)))
  const prompts = sampleInScope ? [
    'How much notice do I need for five working days off?',
    'How many hours of unused paid time off can I carry over?',
    'What is the CEO salary?'
  ] : quickPrompts
  const promptIcons = [MessageCircle, Quote, Clock3]
  const scopeLabel = scopeRestricted ? selected.length ? `${selected.length} selected` : 'Choose documents' : 'All documents'
  const ready = documents.length > 0 && (!scopeRestricted || selected.length > 0)
  const providerStatus = runtimeInfo?.ai ? runtimeInfo.embeddingsConfigured ? 'AI + vector search' : 'AI + keyword search' : runtimeInfo ? 'Local search' : 'Server status unknown'
  return (
    <main className="workspace-shell" onDragOver={e => {
      if (!e.dataTransfer.types.includes('Files')) return
      e.preventDefault(); setDragging(true)
    }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false) }} onDrop={onDrop}>
      {dragging && <div className="drop-overlay"><div><FileUp size={38}/><h2>Drop to upload</h2><p>PDF, DOCX, TXT or MD</p></div></div>}
      {navOpen && <button className="nav-backdrop" onClick={() => setNavOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${navOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand"><Brand/><button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setNavOpen(false)}><X size={20}/></button></div>
        <button className="new-chat-button" onClick={startNewChat}><Plus size={19}/> New chat <span>+</span></button>
        <nav aria-label="Workspace" className="sidebar-nav">
          <button className={`nav-item ${activeTab === 'chat' ? 'nav-active' : ''}`} aria-current={activeTab === 'chat' ? 'page' : undefined} onClick={openChat}><MessageSquareText size={19}/> Chat</button>
          <button className={`nav-item ${activeTab === 'library' ? 'nav-active' : ''}`} aria-current={activeTab === 'library' ? 'page' : undefined} onClick={openLibrary}><FolderOpen size={19}/> Library <span className="nav-count">{documents.length}</span></button>
        </nav>
        <div className="sidebar-doc-head"><span>Recent files</span><button className="icon-button" onClick={() => fileInput.current?.click()} disabled={uploadBusy} aria-label="Upload a document"><Plus size={17}/></button></div>
        <div className="sidebar-doc-list">
          {documents.slice(0, 7).map(doc => <button className="sidebar-doc" key={doc.id} title={doc.name} onClick={() => chooseDocument(doc.id)}><span className="file-mini"><FileText size={16}/></span><span>{doc.name}</span></button>)}
          {!documents.length && <p className="sidebar-empty">No documents yet</p>}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><ShieldCheck size={18}/><div><b>Grounded by design</b><span>Answers cite your files.</span></div></div>
          <div className="user-card"><div className="user-avatar">{initials(user.name)}</div><span className="user-info"><b>{user.name}</b><small>Personal workspace</small></span><button className="icon-button" aria-label="Sign out" title="Sign out" onClick={logout}><LogOut size={19}/></button></div>
        </div>
      </aside>
      <section className="main-area">
        <header className="topbar">
          <div className="topbar-title"><button className="icon-button mobile-menu" onClick={() => setNavOpen(true)} aria-label="Open navigation"><Menu size={22}/></button><span className="breadcrumb">{activeTab === 'chat' ? 'Chat' : 'Library'}</span></div>
          <div className="topbar-right">
            <span className={`ai-status ${runtimeInfo?.ai ? 'ai-status-configured' : ''}`} title={runtimeInfo?.ai ? `${runtimeInfo.ai.provider} · ${runtimeInfo.ai.model}; relevant excerpts are sent for answers. ${runtimeInfo.embeddingsConfigured ? 'Uploaded passages may also be sent for embeddings.' : 'Paid embeddings are disabled.'}` : 'Local document search; no answer model configured.'}><span className="status-dot"/>{providerStatus}</span>
            <button className="button secondary topbar-upload" onClick={() => fileInput.current?.click()} disabled={uploadBusy}><Plus size={17}/><span>{uploadBusy ? 'Uploading…' : 'Upload'}</span></button>
          </div>
        </header>
        {activeTab === 'chat' ? (
          <section className="chat-page">
            <div className={`chat-content ${messages.length ? 'chat-content-active' : ''}`}>
              {!messages.length ? <div className="welcome-block">
                <DocumentArt/>
                <h1>{documents.length ? 'What are you curious about?' : 'Meet your documents.'}</h1>
                <p>{documents.length ? 'Ask a question. Find the answer in your files.' : 'Upload a file and discover the answers within.'}</p>
                {documents.length ? <div className="quick-prompts">
                  {prompts.map((q, i) => { const Icon = promptIcons[i]!; return <button key={q} disabled={busy || !ready} onClick={() => void ask(q)}><span className={`prompt-icon prompt-tone-${i}`}><Icon size={19}/></span><span>{q}</span><ArrowRight className="prompt-arrow" size={16}/></button> })}
                </div> : <div className="first-upload">
                  <button className="button primary first-upload-button" disabled={uploadBusy} onClick={() => fileInput.current?.click()}><FileUp size={19}/>{uploadBusy ? 'Reading your file…' : 'Upload a document'}</button>
                  <span>PDF, DOCX, TXT, MD · 20 MB max</span>
                  <button className="demo-document-button" disabled={uploadBusy} onClick={() => void loadDemo()}><Sparkles size={17}/> Try a fictional sample document <ArrowRight size={15}/></button>
                </div>}
              </div> : <div className="conversation" role="log" aria-label="Conversation" aria-live="polite">
                {messages.map((message, i) => <article className={`message-row ${message.role}`} key={`${i}-${message.role}`}>
                  <div className={`message-avatar ${message.role}`}>{message.role === 'assistant' ? <Sparkles size={19}/> : initials(user.name)}</div>
                  <div className="message-body">
                    <div className="message-author">{message.role === 'assistant' ? 'ViralLens' : 'You'}
                      {message.role === 'assistant' && fallbackLabel(message) && <span className={`local-badge ${message.sources?.length ? 'badge-supported' : 'badge-muted'}`} title={fallbackTitle(message)}>{fallbackLabel(message)}</span>}
                    </div>
                    <div className="message-text">{message.content.split(/\n/).map((line, idx) => {
                      if (!line) return <div className="message-gap" key={idx}/>
                      const text = line.replace(/^> /, '').replace(/^[-*]\s+/, '• ')
                      const children = text.split(/(\[\d+\])/g).map((part, j) => {
                        const source = /^\[(\d+)\]$/.test(part) ? message.sources?.find(s => s.index === Number(part.slice(1, -1))) : undefined
                        return source ? <button key={j} className="inline-citation" aria-label={`Open citation ${source.index}`} onClick={() => setActiveSource(`${i}:${source.id}`)}>{source.index}</button> : part
                      })
                      return line.startsWith('> ') ? <blockquote key={idx}>{children}</blockquote> : <p key={idx}>{children}</p>
                    })}</div>
                    {!!message.sources?.length && <div className="sources-block">
                      <div className="sources-label"><BookOpen size={15}/> Sources <span>{message.sources.length}</span></div>
                      <div className="source-list">{message.sources.map(source => <div className="source-entry" key={source.id}>
                        <SourceCard source={source} selected={activeSource === `${i}:${source.id}`} onClick={() => setActiveSource(current => current === `${i}:${source.id}` ? null : `${i}:${source.id}`)} />
                        {activeSource === `${i}:${source.id}` && <div className="source-detail"><div className="source-detail-top"><span><Quote size={15}/> Cited passage</span><button className="icon-button" aria-label="Close source passage" onClick={() => setActiveSource(null)}><X size={16}/></button></div><p>{source.excerpt}</p></div>}
                      </div>)}</div>
                    </div>}
                  </div>
                </article>)}
                {busy && <article className="message-row assistant" aria-label="Searching documents"><div className="message-avatar assistant"><Sparkles size={19}/></div><div className="message-body"><div className="message-author">ViralLens</div><div className="typing"><i/><i/><i/><span>Finding evidence…</span></div></div></article>}
                <div ref={chatEnd}/>
              </div>}
            </div>
            <div className="composer-wrap">
              {error && <div className="inline-error" role="alert"><span>{error}</span><button className="icon-button" onClick={() => setError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
              <div className="composer">
                <div className="composer-scope">
                  <div className="scope-anchor">
                    <button className="scope-button" disabled={busy || !documents.length} aria-expanded={scopeOpen} onClick={() => setScopeOpen(o => !o)}><Files size={16}/>{scopeLabel}<ChevronDown size={15}/></button>
                    {scopeOpen && <div className="scope-picker" role="group" aria-label="Choose documents">
                      <div className="scope-picker-heading"><b>Search in</b><button className="icon-button" aria-label="Close file selection" onClick={() => setScopeOpen(false)}><X size={16}/></button></div>
                      <button className="scope-option" aria-pressed={!scopeRestricted} onClick={() => { setSelected([]); setScopeRestricted(false); setScopeOpen(false) }}><Files size={16}/><span>All documents</span>{!scopeRestricted && <Check size={16}/>}</button>
                      {documents.map(d => <button className="scope-option" key={d.id} aria-pressed={scopeRestricted && selected.includes(d.id)} disabled={busy} onClick={() => { setScopeRestricted(true); setSelected(ids => ids.includes(d.id) ? ids.filter(id => id !== d.id) : [...ids, d.id]) }}><FileText size={16}/><span>{d.name}</span>{selected.includes(d.id) && <Check size={16}/>}</button>)}
                      <button className="button primary scope-done" onClick={() => setScopeOpen(false)}>Done</button>
                    </div>}
                  </div>
                  {scopeRestricted && selected.length > 0 && <span className="scope-summary" title={documents.filter(d => selected.includes(d.id)).map(d => d.name).join(', ')}>{selected.length === 1 ? documents.find(d => d.id === selected[0])?.name : `${selected.length} files selected`}</span>}
                </div>
                <textarea ref={questionRef} rows={2} maxLength={2000} placeholder={documents.length ? 'Ask anything about your documents…' : 'Upload a document to begin…'} aria-label="Ask a question" value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={handleKey} disabled={!ready}/>
                <div className="composer-footer"><button className="icon-button composer-upload" title="Attach document" aria-label="Attach document" onClick={() => fileInput.current?.click()} disabled={uploadBusy}><Paperclip size={20}/></button><div className="composer-send-group"><span className="key-hint">Enter to send</span><button className="send-button" aria-label="Send question" disabled={!question.trim() || busy || !ready} onClick={() => void ask()}><ArrowUp size={22}/></button></div></div>
              </div>
              <p className="composer-caption">{runtimeInfo?.ai ? 'Relevant text is sent to your configured AI provider. ' : ''}Always check the cited sources.</p>
            </div>
          </section>
        ) : <section className="library-page">
          <div className="library-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h1>Library<span>.</span></h1><p>{documents.length} {documents.length === 1 ? 'document' : 'documents'} · {formatSize(totalSize)}</p></div><button className="button primary" onClick={() => fileInput.current?.click()} disabled={uploadBusy}><Plus size={19}/>{uploadBusy ? 'Uploading…' : 'Add documents'}</button></div>
          <button className="upload-zone" onClick={() => fileInput.current?.click()} disabled={uploadBusy}><span className="upload-icon"><FileUp size={26}/></span><span><b>{uploadBusy ? 'Reading your documents…' : 'Drop files or browse'}</b><small>PDF, DOCX, TXT, MD · up to 20 MB</small></span><ArrowRight size={20}/></button>
          {error && <div className="inline-error" role="alert"><span>{error}</span><button className="icon-button" onClick={() => setError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
          <div className="library-toolbar"><h2>All documents <span>{documents.length}</span></h2>{documents.length > 0 && <label className="search-box"><Search size={18}/><input aria-label="Search documents" placeholder="Search files" value={filter} onChange={e => setFilter(e.target.value)}/></label>}</div>
          {visibleDocs.length ? <div className="document-list">
            {visibleDocs.map((doc, i) => <article className="document-row" key={doc.id}><div className={`doc-file-icon doc-tone-${i % 3}`}><FileText size={25}/><span>{doc.name.split('.').pop()?.slice(0, 4).toUpperCase()}</span></div><div className="doc-name"><b title={doc.name}>{doc.name}</b><span>{timeAgo(doc.created_at)} <i/> {formatSize(doc.size)} <i/> {doc.page_count ? `${doc.page_count} pages` : `${doc.chunk_count} sections`}</span></div><span className="indexed-tag"><Check size={14}/> Ready</span><button className="doc-ask" onClick={() => chooseDocument(doc.id)}>Ask <ArrowRight size={16}/></button><button className="icon-button delete-doc" aria-label={`Delete ${doc.name}`} title="Delete document" onClick={() => void removeDoc(doc)}><Trash2 size={18}/></button></article>)}
          </div> : <div className="empty-library"><div className="empty-art"><FolderOpen size={34}/></div><h3>{documents.length ? 'No matching files' : 'Your library is empty'}</h3><p>{documents.length ? 'Try a different search.' : 'Add your first document to start exploring.'}</p>{documents.length ? <button className="button secondary" onClick={() => setFilter('')}>Clear search</button> : <button className="demo-document-button" disabled={uploadBusy} onClick={() => void loadDemo()}><Sparkles size={16}/> Try a fictional sample document <ArrowRight size={15}/></button>}</div>}
          <p className="library-foot"><ShieldCheck size={15}/>{runtimeInfo?.ai ? 'Files are scoped to your account; text is sent to the configured provider.' : 'Files are scoped to your account.'}</p>
        </section>}
      </section>
      <input ref={fileInput} type="file" accept=".pdf,.docx,.txt,.md" multiple hidden onChange={(e: ChangeEvent<HTMLInputElement>) => e.target.files && void upload(e.target.files)}/>
      {toast && <div className="toast" role="status"><span><Check size={17}/></span>{toast}<button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast('')}><X size={16}/></button></div>}
    </main>
  )
}

export default function Page() {
  return <App />
}
