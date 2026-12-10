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
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  FileText,
  Files,
  FileUp,
  LogOut,
  MessageSquareText,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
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

type Answer = { answer: string; sources: Source[]; mode: string }
const quickPrompts = [
  'What are the key takeaways?',
  'Summarize the main points',
  'What deadlines should I know about?',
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
        <a className="brand brand-light" href="#">
          <span className="brand-mark inline-flex items-center justify-center">
            <BookOpen size={20} />
          </span>{' '}
          virallens<span className="brand-period">.</span>
        </a>
        <div className="story-copy">
          <span className="eyebrow light-eyebrow">
            <span className="pulse-dot" /> A little clarity, on every page
          </span>
          <h1>
            Your documents
            <br />
            have <em>answers.</em>
          </h1>
          <p>
            Ask a question in plain language. Get a clear answer, backed by the
            exact passages it came from.
          </p>
          <div className="story-card">
            <div className="mini-avatar">
              <Sparkles size={16} />
            </div>
            <div>
              <p>“What does the agreement say about notice?”</p>
              <small>
                Grounded in <b>Service_Agreement.pdf · p. 8</b>
              </small>
            </div>
            <span className="citation-chip">[1]</span>
          </div>
        </div>
        <div className="story-foot">
          <ShieldCheck size={16} /> Your library is private to your account
        </div>
      </section>
      <section className="auth-side">
        <div className="auth-topnote">
          YOUR OWN DOCUMENTS. YOUR OWN ANSWERS.
        </div>
        <div className="auth-form-wrap">
          <div className="auth-heading">
            <span className="small-icon">
              <Sparkles size={18} />
            </span>
            <h2>
              {mode === 'signup'
                ? 'Make room for clarity.'
                : 'Good to see you again.'}
            </h2>
            <p>
              {mode === 'signup'
                ? 'Create a private library for the things you need to know.'
                : 'Pick up where you left off.'}
            </p>
          </div>
          <form className="auth-form" onSubmit={submit}>
            {mode === 'signup' && (
              <label>
                Your name
                <input
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  required
                  minLength={2}
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={
                  mode === 'signup' ? 'new-password' : 'current-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'signup' ? 'At least 10 characters' : 'Your password'
                }
                required
                minLength={mode === 'signup' ? 10 : 1}
              />
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button className="button button-dark auth-submit" disabled={busy}>
              {busy
                ? 'One moment…'
                : mode === 'signup'
                  ? 'Create your account'
                  : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>
          <div className="auth-switch">
            {mode === 'signup'
              ? 'Already have an account?'
              : 'New to ViralLens?'}{' '}
            <button
              onClick={() => {
                setMode(mode === 'signup' ? 'login' : 'signup')
                setError('')
              }}
            >
              {mode === 'signup' ? 'Sign in' : 'Create an account'}
            </button>
          </div>
          <div className="privacy-note">
            <ShieldCheck size={15} /> Documents are stored on this server and
            only accessible to your account.
          </div>
        </div>
        <div className="auth-footer">
          <span>VIRALLENS · DOCUMENT INTELLIGENCE</span>
          <span>
            Private by design <span className="green-dot" />
          </span>
        </div>
      </section>
    </main>
  )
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
    >
      <span className="source-number">{source.index}</span>
      <span className="source-copy">
        <b>{source.documentName}</b>
        <small>
          {source.page ? `Page ${source.page}` : 'Document excerpt'}{' '}
          <span>·</span> “{source.excerpt.slice(0, 95)}
          {source.excerpt.length > 95 ? '…' : ''}”
        </small>
      </span>
      <ArrowRight size={15} />
    </button>
  )
}
function App() {
  const [token, setToken] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploadBusy, setUploadBusy] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [dragging, setDragging] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'chat' | 'library'>('chat')
  const [activeSource, setActiveSource] = useState<Source | null>(null)
  const [filter, setFilter] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const chatEnd = useRef<HTMLDivElement>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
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
      .then((r) => setDocuments(r.documents))
      .catch(() => undefined)
  }
  function logout() {
    void api('/api/auth/logout', token, { method: 'POST' }).catch(() => undefined)
    localStorage.removeItem('virallens-token')
    setToken('')
    setUser(null)
    setDocuments([])
    setMessages([])
  }
  async function upload(files: FileList | File[]) {
    const batch = Array.from(files)
    if (!batch.length) return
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
      setDocuments(r.documents)
      if (added)
        setToast(
          `${added} ${added === 1 ? 'document' : 'documents'} ready to explore`,
        )
    } catch {}
    setUploadBusy(false)
    if (fileInput.current) fileInput.current.value = ''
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
    if (!documents.length) {
      setError('Add a document to your library before asking a question.')
      return
    }
    setError('')
    setQuestion('')
    setMessages((m) => [...m, { role: 'user', content: clean }])
    setBusy(true)
    try {
      const result = await api<Answer>('/api/chat', token, {
        method: 'POST',
        body: JSON.stringify({
          question: clean,
          ...(selected.length ? { documentIds: selected } : {}),
        }),
      })
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: result.answer,
          sources: result.sources,
          mode: result.mode,
        },
      ])
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Something went wrong.',
        },
      ])
    } finally {
      setBusy(false)
      questionRef.current?.focus()
    }
  }
  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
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
  return (
    <main
      className="workspace-shell"
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false)
      }}
      onDrop={onDrop}
    >
      {dragging && (
        <div className="drop-overlay">
          <div>
            <FileUp size={34} />
            <h2>Drop it here</h2>
            <p>PDF, Word, Markdown or text · up to 20 MB</p>
          </div>
        </div>
      )}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <a className="brand" href="#">
            <span className="brand-mark inline-flex items-center justify-center">
              <BookOpen size={19} />
            </span>{' '}
            virallens<span className="brand-period">.</span>
          </a>
          <span className="workspace-label">PERSONAL WORKSPACE</span>
        </div>
        <div className="nav-label">YOUR SPACE</div>
        <button
          className={`nav-item ${activeTab === 'chat' ? 'nav-active' : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          <MessageSquareText size={17} /> Ask your documents{' '}
          <span className="nav-count">↵</span>
        </button>
        <button
          className={`nav-item ${activeTab === 'library' ? 'nav-active' : ''}`}
          onClick={() => setActiveTab('library')}
        >
          <Files size={17} /> My library{' '}
          <span className="nav-count">{documents.length}</span>
        </button>
        <div className="sidebar-doc-head">
          <span className="nav-label">RECENT DOCUMENTS</span>
          <button
            aria-label="Upload a document"
            onClick={() => fileInput.current?.click()}
          >
            <Plus size={16} />
          </button>
        </div>
        <div className="sidebar-doc-list">
          {documents.slice(0, 6).map((doc) => (
            <button
              className="sidebar-doc"
              key={doc.id}
              onClick={() => setActiveTab('library')}
              title={doc.name}
            >
              <span className="file-mini">
                <FileText size={14} />
              </span>
              <span>{doc.name}</span>
            </button>
          ))}
          {!documents.length && (
            <p className="sidebar-empty">Your first upload will appear here.</p>
          )}
        </div>
        <div className="sidebar-tip">
          <div className="tip-icon">
            <CircleHelp size={16} />
          </div>
          <div>
            <b>A note on answers</b>
            <p>
              Every answer is grounded in your files. Always follow the source
              when making a decision.
            </p>
          </div>
        </div>
        <div className="user-card">
          <div className="user-avatar">{initials(user.name)}</div>
          <span className="user-info">
            <b>{user.name}</b>
            <small>Personal account</small>
          </span>
          <button className="icon-button" title="Sign out" onClick={logout}>
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>{' '}
            <b>{activeTab === 'chat' ? 'Ask your documents' : 'My library'}</b>
          </div>
          <div className="topbar-right">
            <span className="secure-label">
              <ShieldCheck size={15} /> PRIVATE LIBRARY
            </span>
            <span className="topbar-divider" />
            <button
              className="button button-quiet"
              onClick={() => setActiveTab('library')}
            >
              <Files size={16} /> {documents.length}{' '}
              {documents.length === 1 ? 'document' : 'documents'}
            </button>
          </div>
        </header>
        {activeTab === 'chat' ? (
          <section className="chat-page">
            <div
              className={`chat-content ${messages.length ? 'chat-content-active' : ''}`}
            >
              {messages.length === 0 ? (
                <div className="welcome-block">
                  <span className="eyebrow">
                    <span className="green-dot" /> YOUR PERSONAL RESEARCH
                    ASSISTANT
                  </span>
                  <h1>
                    A clearer view
                    <br />
                    starts <em>right here.</em>
                  </h1>
                  <p>
                    Ask a question. Get a straight answer, with the receipts.
                  </p>
                  <div className="welcome-details">
                    <span>
                      <ShieldCheck size={14} /> Private to you
                    </span>
                    <span>
                      <BookOpen size={14} />{' '}
                      {documents.length
                        ? `${documents.length} ${documents.length === 1 ? 'document' : 'documents'} ready`
                        : 'Your documents, your answers'}
                    </span>
                  </div>
                  <div className="quick-ask-label">
                    TRY ASKING <span />
                  </div>
                  <div className="quick-prompts">
                    {quickPrompts.map((q) => (
                      <button
                        key={q}
                        onClick={() => {
                          if (documents.length) void ask(q)
                          else {
                            setError(
                              'Upload a document first — then we can find the answer together.',
                            )
                            setActiveTab('library')
                          }
                        }}
                      >
                        {q}
                        <ArrowUp size={14} />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="conversation">
                  {messages.map((message, i) => (
                    <article
                      className={`message-row ${message.role}`}
                      key={`${i}-${message.role}`}
                    >
                      <div className={`message-avatar ${message.role}`}>
                        {message.role === 'assistant' ? (
                          <Sparkles size={16} />
                        ) : (
                          initials(user.name)
                        )}
                      </div>
                      <div className="message-body">
                        <span className="message-author">
                          {message.role === 'assistant' ? 'VIRALLENS' : 'YOU'}
                          {message.mode === 'local' && (
                            <span className="local-badge">LOCAL ANSWER</span>
                          )}
                        </span>
                        <div className="message-text">
                          {message.content
                            .split(/\n/)
                            .map((line, idx) =>
                              line.startsWith('> ') ? (
                                <blockquote key={idx}>
                                  {line.slice(2)}
                                </blockquote>
                              ) : (
                                <p key={idx}>{line || <br />}</p>
                              ),
                            )}
                        </div>
                        {!!message.sources?.length && (
                          <div className="sources-block">
                            <div className="sources-label">
                              THE PAPER TRAIL{' '}
                              <span>
                                {message.sources.length}{' '}
                                {message.sources.length === 1
                                  ? 'SOURCE'
                                  : 'SOURCES'}
                              </span>
                            </div>
                            {message.sources.slice(0, 3).map((source) => (
                              <SourceCard
                                key={source.id}
                                source={source}
                                selected={activeSource?.id === source.id}
                                onClick={() =>
                                  setActiveSource(
                                    activeSource?.id === source.id
                                      ? null
                                      : source,
                                  )
                                }
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                  {busy && (
                    <article className="message-row assistant">
                      <div className="message-avatar assistant">
                        <Sparkles size={16} />
                      </div>
                      <div className="message-body">
                        <span className="message-author">VIRALLENS</span>
                        <div className="typing">
                          <i />
                          <i />
                          <i />
                          <span>Looking through your documents…</span>
                        </div>
                      </div>
                    </article>
                  )}
                  <div ref={chatEnd} />
                </div>
              )}
              {activeSource && (
                <div className="source-detail">
                  <div className="source-detail-top">
                    <span>
                      <FileText size={15} />
                      {activeSource.documentName}
                      {activeSource.page ? ` · page ${activeSource.page}` : ''}
                    </span>
                    <button
                      className="icon-button"
                      onClick={() => setActiveSource(null)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p>{activeSource.excerpt}</p>
                  <span className="source-detail-note">
                    MATCHED PASSAGE · STORED PRIVATELY
                  </span>
                </div>
              )}
              {error && (
                <div className="inline-error" role="alert">
                  <span>{error}</span>
                  <button onClick={() => setError('')} aria-label="Dismiss">
                    <X size={15} />
                  </button>
                </div>
              )}
              <div className="composer-wrap">
                <div className="scope-row">
                  <span>
                    <Search size={13} />
                  </span>
                  <span>
                    {selected.length
                      ? `Searching ${selected.length} selected ${selected.length === 1 ? 'document' : 'documents'}`
                      : `Searching all ${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`}
                  </span>
                  <span className="scope-dot" />
                  <button
                    onClick={() =>
                      setSelected(
                        selected.length ? [] : documents.map((d) => d.id),
                      )
                    }
                  >
                    {selected.length ? 'Use all' : 'Choose files'}
                    <ChevronDown size={13} />
                  </button>
                </div>
                {selected.length > 0 && (
                  <div className="selected-docs">
                    {documents
                      .filter((d) => selected.includes(d.id))
                      .map((d) => (
                        <button
                          key={d.id}
                          onClick={() =>
                            setSelected((ids) =>
                              ids.filter((id) => id !== d.id),
                            )
                          }
                        >
                          {d.name}
                          <X size={12} />
                        </button>
                      ))}
                  </div>
                )}
                <div className="composer">
                  <textarea
                    ref={questionRef}
                    rows={2}
                    maxLength={2000}
                    placeholder={
                      documents.length
                        ? 'Ask anything about your documents…'
                        : 'Upload a document to get started…'
                    }
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={handleKey}
                    disabled={!documents.length}
                  />
                  <div className="composer-footer">
                    <span>
                      Answers include source passages{' '}
                      <span className="key-hint">↵</span>
                    </span>
                    <button
                      className="send-button"
                      aria-label="Send question"
                      onClick={() => void ask()}
                      disabled={!question.trim() || busy || !documents.length}
                    >
                      <ArrowUp size={19} />
                    </button>
                  </div>
                </div>
                <div className="composer-caption">
                  VIRALLENS CAN MAKE MISTAKES. CHECK THE CITED PASSAGES BEFORE
                  YOU ACT.
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="library-page">
            <div className="library-heading">
              <div>
                <span className="eyebrow">
                  <span className="green-dot" /> YOUR PRIVATE COLLECTION
                </span>
                <h1>
                  Your <em>library.</em>
                </h1>
                <p>A quiet home for the things you need to know.</p>
              </div>
              <button
                className="button button-dark"
                onClick={() => fileInput.current?.click()}
                disabled={uploadBusy}
              >
                <FileUp size={16} />
                {uploadBusy ? 'Adding files…' : 'Add documents'}
              </button>
            </div>
            <div className="library-stats">
              <div className="stat-cell">
                <span>IN YOUR LIBRARY</span>
                <b>
                  {documents.length.toString().padStart(2, '0')}{' '}
                  <small>files</small>
                </b>
              </div>
              <div className="stat-cell">
                <span>SPACE USED</span>
                <b>{formatSize(totalSize)}</b>
              </div>
              <div className="stat-cell">
                <span>SUPPORTED FORMATS</span>
                <b>
                  PDF <small>·</small> DOCX <small>·</small> TXT{' '}
                  <small>·</small> MD
                </b>
              </div>
              <div className="stat-cell">
                <span>PER FILE</span>
                <b>
                  20 <small>MB max</small>
                </b>
              </div>
            </div>
            <div
              className={`upload-zone ${uploadBusy ? 'uploading' : ''}`}
              onClick={() => !uploadBusy && fileInput.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && fileInput.current?.click()}
            >
              <div className="upload-icon">
                <FileUp size={21} />
              </div>
              <div>
                <b>
                  {uploadBusy
                    ? 'Reading your documents…'
                    : 'Drop a document here, or browse files'}
                </b>
                <span>
                  PDF, Word, Markdown, or plain text · 20 MB each · 25 files per
                  account
                </span>
              </div>
              <ArrowRight size={17} />
            </div>
            {error && (
              <div className="inline-error library-error" role="alert">
                {error}
                <button onClick={() => setError('')}>
                  <X size={15} />
                </button>
              </div>
            )}
            <div className="library-toolbar">
              <div>
                <h2>
                  All documents <span>{documents.length}</span>
                </h2>
                <p>Only you can see the files in this library.</p>
              </div>
              {documents.length > 4 && (
                <label className="search-box">
                  <Search size={16} />
                  <input
                    placeholder="Find a file…"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                </label>
              )}
            </div>
            {documents.length ? (
              <div className="document-list">
                {visibleDocs.map((doc, index) => (
                  <article className="document-row" key={doc.id}>
                    <div className={`doc-file-icon doc-tone-${index % 3}`}>
                      <FileText size={19} />
                      <span>
                        {doc.name.split('.').pop()?.slice(0, 3).toUpperCase()}
                      </span>
                    </div>
                    <div className="doc-name">
                      <b>{doc.name}</b>
                      <span>
                        {timeAgo(doc.created_at)} <i /> {formatSize(doc.size)}{' '}
                        <i />{' '}
                        {doc.page_count
                          ? `${doc.page_count} pages`
                          : `${doc.chunk_count} indexed sections`}
                      </span>
                    </div>
                    <span className="indexed-tag">
                      <Check size={13} /> READY
                    </span>
                    <button
                      className="doc-ask"
                      onClick={() => {
                        setSelected([doc.id])
                        setActiveTab('chat')
                        setTimeout(() => questionRef.current?.focus(), 0)
                      }}
                    >
                      Ask <ArrowRight size={14} />
                    </button>
                    <button
                      className="icon-button delete-doc"
                      aria-label={`Delete ${doc.name}`}
                      title="Delete document"
                      onClick={() => void removeDoc(doc)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-library">
                <div>
                  <div className="empty-art">
                    <Files size={28} />
                  </div>
                  <h3>A little space for what matters.</h3>
                  <p>
                    Upload your first document to start asking questions. Your
                    files stay private to your account.
                  </p>
                  <button
                    className="button button-dark"
                    onClick={() => fileInput.current?.click()}
                  >
                    <Plus size={16} />
                    Choose a document
                  </button>
                  <span>PDF, DOCX, TXT, MD · 20 MB max</span>
                </div>
              </div>
            )}
            {!documents.length && (
              <div className="library-foot">
                <span>
                  <ShieldCheck size={14} /> Your files are private and never
                  shared with other accounts.
                </span>
                <span>
                  <CircleHelp size={14} /> Scanned PDFs need OCR before upload.
                </span>
              </div>
            )}
          </section>
        )}
      </section>
      <input
        ref={fileInput}
        type="file"
        accept=".pdf,.docx,.txt,.md"
        multiple
        hidden
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          e.target.files && void upload(e.target.files)
        }
      />
      {toast && (
        <div className="toast">
          <span>
            <Check size={15} />
          </span>
          {toast}
          <button onClick={() => setToast('')}>
            <X size={14} />
          </button>
        </div>
      )}
    </main>
  )
}
export default function Page() {
  return <App />
}
