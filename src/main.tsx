import { ClerkProvider } from '@clerk/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { useSyncStore } from './store/useSyncStore'
import { useGraphiteStore } from './store/useGraphiteStore'
import { ClerkConfigError } from './components/auth/ClerkConfigError.tsx'
import { clerkAuthUrls } from './lib/auth-urls'
import { clerkPublishableKey, clerkProxyUrl } from './lib/constants'
import './styles/index.css'

const root = document.getElementById('root')!
const previewAuth = import.meta.env.VITE_GRAPHITE_PREVIEW_AUTH === '1'

if (previewAuth) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
} else if (!clerkPublishableKey?.trim()) {
  createRoot(root).render(
    <StrictMode>
      <ClerkConfigError message="VITE_CLERK_PUBLISHABLE_KEY is not set. Add it to .env.local and restart the dev server." />
    </StrictMode>,
  )
} else {
  createRoot(root).render(
    <StrictMode>
      <ClerkProvider
        publishableKey={clerkPublishableKey}
        proxyUrl={clerkProxyUrl()}
        afterSignOutUrl="/"
        signInUrl={clerkAuthUrls().signInUrl}
        signUpUrl={clerkAuthUrls().signUpUrl}
      >
        <App />
      </ClerkProvider>
    </StrictMode>,
  )
}

if (previewAuth && typeof window !== 'undefined') {
  ;(window as unknown as { __graphiteUiTest?: Record<string, unknown> }).__graphiteUiTest = {
    setSyncStatus: (status: 'synced' | 'syncing' | 'offline' | 'local-only') =>
      useSyncStore.getState().setSyncStatus(status),
    setFocusMode: (on: boolean, taskId?: string | null) =>
      useGraphiteStore.getState().setFocusMode(on, taskId),
    openTaskEditor: (taskId: string) => useGraphiteStore.getState().setEditingTaskId(taskId),
    openCommandPalette: () => useGraphiteStore.getState().setCommandPaletteOpen(true),
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}