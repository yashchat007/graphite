import { create } from 'zustand'

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'local-only'

interface SyncUiState {
  syncStatus: SyncStatus
  lastSyncedAt: string | null
  syncError: string | null
  setSyncStatus: (s: SyncStatus) => void
  setLastSyncedAt: (iso: string | null) => void
  setSyncError: (msg: string | null) => void
  resetSyncUi: () => void
}

export const useSyncStore = create<SyncUiState>((set) => ({
  syncStatus: 'local-only',
  lastSyncedAt: null,
  syncError: null,
  setSyncStatus: (syncStatus) => set({ syncStatus }),
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
  setSyncError: (syncError) => set({ syncError }),
  resetSyncUi: () => set({ syncStatus: 'local-only', lastSyncedAt: null, syncError: null }),
}))