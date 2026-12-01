import type { TaskList } from './types'

export function buildMoveToListMenuItems(
  lists: TaskList[],
  currentListId: string,
): { listId: string; label: string; disabled: boolean }[] {
  return lists.map((list) => ({
    listId: list.id,
    label: list.id === currentListId ? `${list.name} (current)` : `Move to ${list.name}`,
    disabled: list.id === currentListId,
  }))
}