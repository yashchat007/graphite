import {
  DndContext,
  closestCenter,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Copy, MoreHorizontal, Pencil, Play, Star, Trash2 } from 'lucide-react'
import { buildMoveToListMenuItems } from '../../lib/task-menu-items'
import { useRef, useState } from 'react'
import { useCompletedSectionTasks } from '../../hooks/useCompletedTasks'
import { useVisibleTasks } from '../../hooks/useVisibleTasks'
import { parseDisplayTimeRange } from '../../lib/nlp-parser'
import { priorityColor, VAR_COMPLETE, VAR_STARRED } from '../../lib/theme-states'
import { dueLabel } from '../../lib/task-utils'
import type { Task } from '../../lib/types'
import { useGraphiteStore } from '../../store/useGraphiteStore'
import { quickEase } from '../../lib/motion'
import { Chip } from '../ui/Chip'
import { FloatingMenu, MenuItem } from '../ui/FloatingMenu'
import { GlassCard } from '../ui/GlassCard'

function PriorityDot({ task }: { task: Task }) {
  const isToday = dueLabel(task) === 'Today'
  const color = isToday ? 'var(--aurora-accent)' : priorityColor(task.priority)
  return (
    <span
      className="inline-block h-2 w-2 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
      aria-hidden
    />
  )
}

interface TaskCardProps {
  task: Task
  index: number
  sortable?: boolean
}

function TaskCheckbox({
  task,
  completing,
  onComplete,
}: {
  task: Task
  completing: boolean
  onComplete: () => void
}) {
  const done = task.completed || completing

  return (
    <button
      type="button"
      aria-label={task.completed ? 'Completed' : 'Mark complete'}
      onClick={(e) => {
        e.stopPropagation()
        onComplete()
      }}
      className={`focus-ring relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${
        done
          ? ''
          : 'border border-[color-mix(in_srgb,var(--aurora-accent)_32%,white)] bg-[var(--aurora-input-bg)]'
      }`}
      style={done ? { backgroundColor: VAR_COMPLETE } : undefined}
    >
      {completing && (
        <motion.span
          className="absolute inset-0 rounded-full opacity-40"
          style={{ backgroundColor: VAR_COMPLETE }}
          initial={{ scale: 0.5, opacity: 0.5 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.5 }}
        />
      )}
      {(done || completing) && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
    </button>
  )
}

function TaskCardBody({ task, index, sortable = true }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, disabled: !sortable || task.completed })

  const setEditingTaskId = useGraphiteStore((s) => s.setEditingTaskId)
  const setSelected = useGraphiteStore((s) => s.setSelectedTaskId)
  const startStopwatch = useGraphiteStore((s) => s.startStopwatch)
  const setStopwatchFocusTask = useGraphiteStore((s) => s.setStopwatchFocusTask)
  const stopwatchFocusTaskId = useGraphiteStore((s) => s.stopwatch.focusTaskId)
  const listInteractionBlockUntil = useGraphiteStore((s) => s.listInteractionBlockUntil)
  const completeTask = useGraphiteStore((s) => s.completeTask)
  const uncompleteTask = useGraphiteStore((s) => s.uncompleteTask)
  const toggleStar = useGraphiteStore((s) => s.toggleStar)
  const duplicateTask = useGraphiteStore((s) => s.duplicateTask)
  const deleteTask = useGraphiteStore((s) => s.deleteTask)
  const updateTask = useGraphiteStore((s) => s.updateTask)
  const lists = useGraphiteStore((s) => s.lists)

  const focusLoaded = stopwatchFocusTaskId === task.id
  const [menuOpen, setMenuOpen] = useState(false)
  const [completing, setCompleting] = useState(false)
  const menuAnchor = useRef<HTMLButtonElement>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const listName = lists.find((l) => l.id === task.listId)?.name ?? task.listId
  const moveItems = buildMoveToListMenuItems(lists, task.listId)
  const isDone = task.completed
  const isStarred = task.starred && !isDone

  const handleComplete = () => {
    if (task.completed) {
      uncompleteTask(task.id)
      return
    }
    setCompleting(true)
    window.setTimeout(() => {
      completeTask(task.id)
      setCompleting(false)
    }, 600)
  }

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : isDone ? 0.55 : 1,
    zIndex: isDragging ? 20 : undefined,
  }

  const cardShell = (
    <GlassCard
      hoverLift={!isDone}
      cursorGlow={!isDone}
      className={`group p-4 md:p-5 ${sortable ? 'cursor-grab active:cursor-grabbing' : ''} ${
        focusLoaded
          ? 'ring-2 ring-[#6d5bd0] bg-[color-mix(in_srgb,var(--aurora-accent)_14%,white)] shadow-[0_0_0_1px_color-mix(in_srgb,#6d5bd0_35%,transparent)]'
          : ''
      } ${isStarred ? 'border-l-2 pl-[calc(1rem-2px)] md:pl-[calc(1.25rem-2px)]' : ''}`}
      style={
        isStarred
          ? {
              borderLeftColor: VAR_STARRED,
              boxShadow: 'inset 4px 0 24px color-mix(in srgb, var(--aurora-starred) 28%, transparent)',
            }
          : undefined
      }
      onClick={() => {
        if (Date.now() < listInteractionBlockUntil) return
        setSelected(task.id)
        setEditingTaskId(task.id)
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          setSelected(task.id)
          setEditingTaskId(task.id)
        }
      }}
    >
      <motion.div>
        <div className="flex items-start gap-3">
          <TaskCheckbox task={task} completing={completing} onComplete={handleComplete} />

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <PriorityDot task={task} />
              {focusLoaded && (
                <Chip variant="muted" className="!border-[#6d5bd0]/35 !bg-[#6d5bd0]/12 !text-[#5f4fc5]">
                  Focus
                </Chip>
              )}
              <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
                {dueLabel(task)}
              </span>
              {task.dueTime && (
                <span className="text-[11px] text-faint">
                  {parseDisplayTimeRange(task.dueTime, task.endTime)}
                </span>
              )}
            </div>

            <div className="flex items-start justify-between gap-2">
              <h3
                className={`text-base font-semibold text-heading line-clamp-2 ${
                  isDone || completing ? 'line-through decoration-muted/80' : ''
                }`}
              >
                {task.title}
              </h3>
              {focusLoaded ? (
                <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--aurora-accent)_18%,white)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#5f4fc5]">
                  Focus
                </span>
              ) : null}
            </div>

            <p className="mt-1 line-clamp-2 text-sm text-muted">{task.description || 'No description yet.'}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Chip variant="muted">{listName}</Chip>
              {task.priority !== 'none' && (
                <Chip variant="muted" className="capitalize">
                  {task.priority}
                </Chip>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-1">
            {!isDone && (
              <button
                type="button"
                aria-label="Load in focus timer"
                title="Focus"
                onClick={(e) => {
                  e.stopPropagation()
                  setSelected(task.id)
                  setStopwatchFocusTask(task.id)
                  startStopwatch(task.id)
                }}
                className="focus-ring rounded-lg p-1 text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 hover:text-[#5f4fc5]"
              >
                <Play className="h-4 w-4" fill="currentColor" />
              </button>
            )}
            {!isDone && (
              <button
                type="button"
                aria-label={task.starred ? 'Unstar' : 'Star'}
                onClick={(e) => {
                  e.stopPropagation()
                  toggleStar(task.id)
                }}
                className="focus-ring rounded-lg p-1 text-muted hover:text-heading"
              >
                <Star
                  className="h-4 w-4"
                  style={task.starred ? { fill: VAR_STARRED, color: VAR_STARRED } : undefined}
                />
              </button>
            )}
            <button
              ref={menuAnchor}
              type="button"
              aria-label="Task menu"
              aria-expanded={menuOpen}
              onClick={(e) => {
                e.stopPropagation()
                setMenuOpen((o) => !o)
              }}
              className="focus-ring rounded-lg p-1 text-muted hover:bg-lavender-soft"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            <FloatingMenu
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              anchorRef={menuAnchor}
              align="right"
              minWidth={188}
              className="dropdown-opaque"
            >
              <MenuItem
                onClick={() => {
                  setEditingTaskId(task.id)
                  setMenuOpen(false)
                }}
              >
                <Pencil className="h-3.5 w-3.5 shrink-0 text-muted" />
                Edit
              </MenuItem>
              <MenuItem
                onClick={() => {
                  duplicateTask(task.id)
                  setMenuOpen(false)
                }}
              >
                <Copy className="h-3.5 w-3.5 shrink-0 text-muted" />
                Duplicate
              </MenuItem>
              {moveItems.map((item) => (
                <MenuItem
                  key={item.listId}
                  onClick={() => {
                    if (!item.disabled) updateTask(task.id, { listId: item.listId })
                    setMenuOpen(false)
                  }}
                >
                  <span className={item.disabled ? 'text-faint' : ''}>{item.label}</span>
                </MenuItem>
              ))}
              <MenuItem
                onClick={() => {
                  deleteTask(task.id)
                  setMenuOpen(false)
                }}
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0 text-muted" />
                Delete
              </MenuItem>
            </FloatingMenu>
          </div>
        </div>
      </motion.div>
    </GlassCard>
  )

  if (!sortable) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: isDone ? 0.55 : 1, y: 0, scale: 1 }}
        transition={{ delay: index * 0.04, type: 'spring', stiffness: 260, damping: 26 }}
      >
        {cardShell}
      </motion.div>
    )
  }

  const setRefs = (node: HTMLDivElement | null) => {
    scrollRef.current = node
    setNodeRef(node)
  }

  return (
    <motion.div
      ref={setRefs}
      layout={false}
      style={style}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: isDragging ? 0.85 : isDone ? 0.55 : 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.14, ease: 'easeOut' }}
      {...attributes}
      {...listeners}
    >
      {cardShell}
    </motion.div>
  )
}

function SortableTaskCard(props: TaskCardProps) {
  return <TaskCardBody {...props} sortable />
}

function DeleteAllCompletedBar({ count }: { count: number }) {
  const deleteAllCompleted = useGraphiteStore((s) => s.deleteAllCompleted)
  const [confirm, setConfirm] = useState(false)

  if (count === 0) return null

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lavender/20 bg-white/50 px-4 py-3">
      {!confirm ? (
        <>
          <p className="text-xs text-muted">{count} completed task{count === 1 ? '' : 's'}</p>
          <button
            type="button"
            onClick={() => setConfirm(true)}
            className="focus-ring rounded-full border border-lavender/25 px-3 py-1.5 text-xs font-medium text-body hover:bg-lavender-soft"
          >
            Delete all
          </button>
        </>
      ) : (
        <>
          <p className="text-xs text-body">Remove all completed tasks? This syncs everywhere.</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirm(false)}
              className="focus-ring rounded-full px-3 py-1.5 text-xs text-muted hover:bg-lavender-soft"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                deleteAllCompleted()
                setConfirm(false)
              }}
              className="focus-ring rounded-full border border-lavender/30 bg-lavender-soft px-3 py-1.5 text-xs font-medium text-heading"
            >
              Delete all
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export function TaskList() {
  const tasks = useVisibleTasks()
  const completedExtra = useCompletedSectionTasks()
  const activeListId = useGraphiteStore((s) => s.activeListId)
  const reorderTasks = useGraphiteStore((s) => s.reorderTasks)

  const [completedOpen, setCompletedOpen] = useState(true)

  const isCompletedView = activeListId === 'completed'
  const openTasks = isCompletedView ? [] : tasks.filter((t) => !t.completed)
  const inlineCompleted = isCompletedView ? tasks : completedExtra
  const showCompletedSection = !isCompletedView && inlineCompleted.length > 0

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const ids = openTasks.map((t) => t.id)
    const oldIndex = ids.indexOf(String(active.id))
    const newIndex = ids.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) return
    reorderTasks(arrayMove(ids, oldIndex, newIndex))
  }

  const totalVisible =
    openTasks.length + (showCompletedSection || isCompletedView ? inlineCompleted.length : 0)

  if (totalVisible === 0) {
    return (
      <GlassCard className="flex flex-col items-center justify-center gap-2 p-12 text-center">
        <p className="text-lg font-medium text-heading">Nothing here yet</p>
        <p className="max-w-sm text-sm text-muted">
          Add a task with the quick-add bar or press{' '}
          <kbd className="rounded border border-lavender/20 bg-lavender-soft px-1">N</kbd>.
        </p>
      </GlassCard>
    )
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={openTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="relative z-0 flex flex-col gap-3">
          <AnimatePresence initial={false}>
            <motion.div
              key={activeListId}
              className="flex flex-col gap-3"
              initial={{ opacity: 0.55 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={quickEase}
            >
              {openTasks.map((task, i) => (
                <SortableTaskCard key={task.id} task={task} index={i} />
              ))}
            </motion.div>
          </AnimatePresence>

          {showCompletedSection && (
            <div className="mt-2 border-t border-lavender/15 pt-3">
              <button
                type="button"
                className="focus-ring mb-2 flex w-full items-center gap-2 text-left text-xs font-medium uppercase tracking-wide text-muted"
                onClick={() => setCompletedOpen((o) => !o)}
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${completedOpen ? '' : '-rotate-90'}`} />
                Completed ({inlineCompleted.length})
              </button>
              {completedOpen && (
                <div className="flex flex-col gap-3">
                  {inlineCompleted.map((task, i) => (
                    <TaskCardBody key={task.id} task={task} index={i + openTasks.length} sortable={false} />
                  ))}
                </div>
              )}
            </div>
          )}

          {isCompletedView && (
            <motion.div className="flex flex-col gap-3">
              <DeleteAllCompletedBar count={inlineCompleted.length} />
              {inlineCompleted.map((task, i) => (
                <TaskCardBody key={task.id} task={task} index={i} sortable={false} />
              ))}
            </motion.div>
          )}
        </div>
      </SortableContext>
    </DndContext>
  )
}
