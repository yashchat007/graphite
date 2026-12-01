import { createSeedTasks } from './seed.ts'

export const previewAuth = import.meta.env.VITE_GRAPHITE_PREVIEW_AUTH === '1'

/** Demo tasks only when preview mode or after pull confirmed an empty remote account. */
export function shouldSeedDemoTasks(remoteTaskCount: number, local: { seeded: boolean; tasksLength: number }) {
  if (remoteTaskCount > 0) return false
  if (local.seeded || local.tasksLength > 0) return false
  return true
}

export function createDemoSeedTasks() {
  return createSeedTasks()
}