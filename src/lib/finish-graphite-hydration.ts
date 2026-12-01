import { nowIso } from './sync-document'
import { useGraphiteStore } from '../store/useGraphiteStore'

export function finishGraphiteHydration() {
  const { setHydrated } = useGraphiteStore.getState()
  const state = useGraphiteStore.getState()
  const ts = nowIso()
  const tasks = state.tasks ?? []
  const lists = state.lists ?? []
  useGraphiteStore.setState({
    tasks: tasks.map((t) => ({
      ...t,
      updatedAt: t.updatedAt ?? t.createdAt ?? ts,
    })),
    lists: lists.map((l) => ({
      ...l,
      updatedAt: l.updatedAt ?? ts,
    })),
    todayNoteUpdatedAt: state.todayNoteUpdatedAt ?? ts,
    tombstones: state.tombstones ?? [],
  })
  setHydrated(true)
}