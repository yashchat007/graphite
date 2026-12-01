import type { SyncTask } from '../../shared/sync-types'

/** Built-in demo tasks from `createSeedTasks()` — must not overwrite a real Redis account. */
export function isDemoSeedTaskId(taskId: string): boolean {
  return taskId.startsWith('seed-')
}

export function tasksAreDemoSeedsOnly(tasks: { id: string }[]): boolean {
  return tasks.length > 0 && tasks.every((t) => isDemoSeedTaskId(t.id))
}

export function stripDemoSeedTasks<T extends { id: string }>(tasks: T[]): T[] {
  return tasks.filter((t) => !isDemoSeedTaskId(t.id))
}

export function stripDemoSeedSyncDocument<T extends { tasks: SyncTask[] }>(doc: T): T {
  return { ...doc, tasks: stripDemoSeedTasks(doc.tasks) }
}