import { createSeedTasks } from './seed.ts'

export const previewAuth = import.meta.env.VITE_GRAPHITE_PREVIEW_AUTH === '1'

/** Demo tasks only in preview builds (`VITE_GRAPHITE_PREVIEW_AUTH=1`). */
export function shouldSeedDemoTasks(remoteTaskCount: number, local: { seeded: boolean; tasksLength: number }) {
  if (!previewAuth) return false
  if (remoteTaskCount > 0) return false
  if (local.tasksLength > 0) return false
  return true
}

export function createDemoSeedTasks() {
  return createSeedTasks()
}