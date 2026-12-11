import { Menu, Plus } from 'lucide-react'
import type { RuntimeInfo, WorkspaceTab } from '@/lib/workspace'

type Props = {
  activeTab: WorkspaceTab
  runtimeInfo: RuntimeInfo | null
  uploadBusy: boolean
  onOpenNavigation: () => void
  onUpload: () => void
}

export function Topbar({
  activeTab,
  runtimeInfo,
  uploadBusy,
  onOpenNavigation,
  onUpload,
}: Props) {
  const providerStatus = runtimeInfo?.ai
    ? runtimeInfo.embeddingsConfigured
      ? 'AI + vector search'
      : 'AI + keyword search'
    : runtimeInfo
      ? 'Local search'
      : 'Server status unknown'
  const providerTitle = runtimeInfo?.ai
    ? `${runtimeInfo.ai.provider} · ${runtimeInfo.ai.model}; relevant excerpts are sent for answers. ${runtimeInfo.embeddingsConfigured ? 'Uploaded passages may also be sent for embeddings.' : 'Paid embeddings are disabled.'}`
    : 'Local document search; no answer model configured.'

  return (
    <header className="topbar">
      <div className="topbar-title">
        <button
          className="icon-button mobile-menu"
          onClick={onOpenNavigation}
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>
        <span className="breadcrumb">
          {activeTab === 'chat' ? 'Chat' : 'Library'}
        </span>
      </div>
      <div className="topbar-right">
        <span
          className={`ai-status ${runtimeInfo?.ai ? 'ai-status-configured' : ''}`}
          title={providerTitle}
        >
          <span className="status-dot" />
          {providerStatus}
        </span>
        <button
          className="button secondary topbar-upload"
          onClick={onUpload}
          disabled={uploadBusy}
        >
          <Plus size={17} />
          <span>{uploadBusy ? 'Uploading…' : 'Upload'}</span>
        </button>
      </div>
    </header>
  )
}
