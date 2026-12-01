import { DEFAULT_TODAY_NOTE } from '../../shared/today-note'
import { nowIso } from './sync-document'
import { SEED_LISTS } from './seed'
import { useGraphiteStore } from '../store/useGraphiteStore'

/** Synced + persisted fields only — used when switching Clerk accounts. */
export function resetSyncableGraphiteState() {
  useGraphiteStore.setState({
    seeded: false,
    tasks: [],
    lists: [...SEED_LISTS],
    todayNote: DEFAULT_TODAY_NOTE,
    todayNoteUpdatedAt: nowIso(),
    todayNoteCustomized: false,
    tombstones: [],
  })
}