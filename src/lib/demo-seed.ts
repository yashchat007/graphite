/** Built-in demo tasks from `createSeedTasks()` — must not overwrite a real Redis account. */
export function isDemoSeedTaskId(taskId: string): boolean {
  return taskId.startsWith('seed-')
}

export function tasksAreDemoSeedsOnly(tasks: { id: string }[]): boolean {
  return tasks.length > 0 && tasks.every((t) => isDemoSeedTaskId(t.id))
}