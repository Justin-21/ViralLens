import {
  FileText,
  FolderOpen,
  LogOut,
  MessageSquareText,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Brand } from '@/components/shared/brand'
import { initials } from '@/lib/format'
import type { DocumentItem, User } from '@/lib/api'
import type { WorkspaceTab } from '@/lib/workspace'

type Props = {
  user: User
  documents: DocumentItem[]
  activeTab: WorkspaceTab
  open: boolean
  uploadBusy: boolean
  onClose: () => void
  onNewChat: () => void
  onNavigate: (tab: WorkspaceTab) => void
  onUpload: () => void
  onSelectDocument: (id: string) => void
  onLogout: () => void
}

export function Sidebar({
  user,
  documents,
  activeTab,
  open,
  uploadBusy,
  onClose,
  onNewChat,
  onNavigate,
  onUpload,
  onSelectDocument,
  onLogout,
}: Props) {
  return (
    <>
      {open && (
        <button
          className="nav-backdrop"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Brand />
          <button
            className="icon-button mobile-close"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <button className="new-chat-button" onClick={onNewChat}>
          <Plus size={19} /> New chat <span>+</span>
        </button>
        <nav aria-label="Workspace" className="sidebar-nav">
          <button
            className={`nav-item ${activeTab === 'chat' ? 'nav-active' : ''}`}
            aria-current={activeTab === 'chat' ? 'page' : undefined}
            onClick={() => onNavigate('chat')}
          >
            <MessageSquareText size={19} /> Chat
          </button>
          <button
            className={`nav-item ${activeTab === 'library' ? 'nav-active' : ''}`}
            aria-current={activeTab === 'library' ? 'page' : undefined}
            onClick={() => onNavigate('library')}
          >
            <FolderOpen size={19} /> Library{' '}
            <span className="nav-count">{documents.length}</span>
          </button>
        </nav>
        <div className="sidebar-doc-head">
          <span>Recent files</span>
          <button
            className="icon-button"
            onClick={onUpload}
            disabled={uploadBusy}
            aria-label="Upload a document"
          >
            <Plus size={17} />
          </button>
        </div>
        <div className="sidebar-doc-list">
          {documents.slice(0, 7).map((doc) => (
            <button
              className="sidebar-doc"
              key={doc.id}
              title={doc.name}
              onClick={() => onSelectDocument(doc.id)}
            >
              <span className="file-mini">
                <FileText size={16} />
              </span>
              <span>{doc.name}</span>
            </button>
          ))}
          {!documents.length && (
            <p className="sidebar-empty">No documents yet</p>
          )}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <ShieldCheck size={18} />
            <div>
              <b>Grounded by design</b>
              <span>Answers cite your files.</span>
            </div>
          </div>
          <div className="user-card">
            <div className="user-avatar">{initials(user.name)}</div>
            <span className="user-info">
              <b>{user.name}</b>
              <small>Personal workspace</small>
            </span>
            <button
              className="icon-button"
              aria-label="Sign out"
              title="Sign out"
              onClick={onLogout}
            >
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
