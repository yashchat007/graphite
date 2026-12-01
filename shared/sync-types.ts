export type Priority = 'high' | 'medium' | 'low' | 'none'

export interface SyncTask {
  id: string
  title: string
  description: string
  dueDate?: string
  dueTime?: string
  endTime?: string
  priority: Priority
  listId: string
  completed: boolean
  starred: boolean
  order: number
  createdAt: string
  completedAt?: string
  updatedAt: string
  /** @deprecated ignored on import */
  tags?: string[]
  /** @deprecated ignored on import */
  subtasks?: { id: string; title: string; completed: boolean }[]
}

export interface SyncList {
  id: string
  name: string
  updatedAt: string
}

export type TombstoneKind = 'task' | 'list'

export interface Tombstone {
  id: string
  kind: TombstoneKind
  deletedAt: string
}

export interface SyncDocument {
  tasks: SyncTask[]
  lists: SyncList[]
  todayNote: string
  todayNoteUpdatedAt: string
  /** When false or unset and note is empty, clients show the universal default copy. */
  todayNoteCustomized?: boolean
  tombstones: Tombstone[]
}

export const EMPTY_SYNC_DOC: SyncDocument = {
  tasks: [],
  lists: [],
  todayNote: '',
  todayNoteUpdatedAt: new Date(0).toISOString(),
  tombstones: [],
}