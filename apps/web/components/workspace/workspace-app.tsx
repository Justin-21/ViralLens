'use client'

import { useRef, useState } from 'react'
import { AuthScreen } from '@/components/auth/auth-screen'
import { ChatPanel } from '@/components/chat/chat-panel'
import { LibraryPanel } from '@/components/library/library-panel'
import {
  LoadingScreen,
  SessionErrorScreen,
  Toast,
} from '@/components/shared/feedback'
import { useSession } from '@/hooks/use-session'
import { useDocumentLibrary } from '@/hooks/use-document-library'
import { useChat } from '@/hooks/use-chat'
import { useNotifications } from '@/hooks/use-notifications'
import type { DocumentItem } from '@/lib/api'
import type { WorkspaceTab } from '@/lib/workspace'
import {
  FileInputs,
  WorkspaceDropZone,
  type FilePickerHandle,
} from './file-inputs'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'

export function WorkspaceApp() {
  const session = useSession()
  const notifications = useNotifications()
  const library = useDocumentLibrary({
    token: session.token,
    documents: session.documents,
    setDocuments: session.setDocuments,
    onError: notifications.setError,
    onToast: notifications.setToast,
  })
  const chat = useChat({
    token: session.token,
    documents: session.documents,
    uploadBusy: library.uploadBusy,
    onError: notifications.setError,
  })
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat')
  const [navOpen, setNavOpen] = useState(false)
  const [scopeOpen, setScopeOpen] = useState(false)
  const filePicker = useRef<FilePickerHandle>(null)

  function navigate(tab: WorkspaceTab) {
    setActiveTab(tab)
    setNavOpen(false)
  }

  function startNewChat() {
    chat.reset()
    setScopeOpen(false)
    navigate('chat')
    notifications.setError('')
  }

  function selectDocument(id: string) {
    chat.selectDocument(id)
    setScopeOpen(false)
    navigate('chat')
    setTimeout(() => chat.questionRef.current?.focus(), 0)
  }

  function logout() {
    chat.reset()
    library.reset()
    notifications.clear()
    setScopeOpen(false)
    navigate('chat')
    session.logout()
  }

  function upload(files: File[], document?: DocumentItem) {
    void library.upload(files, document, chat.invalidate)
  }

  const onUpload = () => filePicker.current?.open()
  const onLoadDemo = () => void library.loadDemo(chat.invalidate)
  const onDismissError = () => notifications.setError('')

  if (session.loading) return <LoadingScreen />
  if (session.sessionError)
    return (
      <SessionErrorScreen
        message={session.sessionError}
        onRetry={() => void session.restoreSession()}
        onLogout={logout}
      />
    )
  if (!session.token || !session.user)
    return <AuthScreen onLogin={session.acceptLogin} />

  const aiConfigured = Boolean(session.runtimeInfo?.ai)

  return (
    <WorkspaceDropZone onUpload={upload}>
      <Sidebar
        user={session.user}
        documents={session.documents}
        activeTab={activeTab}
        open={navOpen}
        uploadBusy={library.uploadBusy}
        onClose={() => setNavOpen(false)}
        onNewChat={startNewChat}
        onNavigate={navigate}
        onUpload={onUpload}
        onSelectDocument={selectDocument}
        onLogout={logout}
      />
      <section className="main-area">
        <Topbar
          activeTab={activeTab}
          runtimeInfo={session.runtimeInfo}
          uploadBusy={library.uploadBusy}
          onOpenNavigation={() => setNavOpen(true)}
          onUpload={onUpload}
        />
        {activeTab === 'chat' ? (
          <ChatPanel
            messages={chat.messages}
            userName={session.user.name}
            onQuickAsk={(question) => void chat.ask(question)}
            onLoadDemo={onLoadDemo}
            composer={{
              scope: {
                documents: session.documents,
                selected: chat.selected,
                restricted: chat.scopeRestricted,
                open: scopeOpen,
                busy: chat.busy || library.uploadBusy,
                onOpenChange: setScopeOpen,
                onSelectAll: chat.selectAll,
                onToggleDocument: chat.toggleDocument,
              },
              question: chat.question,
              questionRef: chat.questionRef,
              ready: chat.ready,
              busy: chat.busy,
              uploadBusy: library.uploadBusy,
              aiConfigured,
              error: notifications.error,
              onQuestionChange: chat.setQuestion,
              onAsk: () => void chat.ask(),
              onUpload,
              onDismissError,
            }}
          />
        ) : (
          <LibraryPanel
            documents={session.documents}
            uploadBusy={library.uploadBusy}
            aiConfigured={aiConfigured}
            error={notifications.error}
            filter={library.filter}
            onFilterChange={library.setFilter}
            onUpload={onUpload}
            onLoadDemo={onLoadDemo}
            onAsk={selectDocument}
            onReplace={(document) => filePicker.current?.replace(document)}
            onDelete={(document) =>
              void library.removeDoc(document, chat.removeDocument)
            }
            onDismissError={onDismissError}
          />
        )}
      </section>
      <FileInputs ref={filePicker} onUpload={upload} />
      <Toast
        message={notifications.toast}
        onDismiss={() => notifications.setToast('')}
      />
    </WorkspaceDropZone>
  )
}
