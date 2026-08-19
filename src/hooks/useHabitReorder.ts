import { useState, type ButtonHTMLAttributes, type DragEvent, type HTMLAttributes } from 'react'
import type { Habit } from '../types'

export type ReorderHabits = (activeId: string, targetId: string, visibleIds: string[]) => void

export interface HabitReorderBindings {
  itemProps: HTMLAttributes<HTMLElement>
  handleProps: ButtonHTMLAttributes<HTMLButtonElement>
  isDragging: boolean
  isDragOver: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  moveUp: () => void
  moveDown: () => void
}

export function useHabitReorder(habits: Habit[], onReorder: ReorderHabits) {
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const visibleIds = habits.map((habit) => habit.id)

  function clearDrag() {
    setDraggingId(null)
    setDragOverId(null)
  }

  function bindingsFor(habitId: string): HabitReorderBindings {
    const index = visibleIds.indexOf(habitId)

    return {
      itemProps: {
        onDragEnter: (event: DragEvent<HTMLElement>) => {
          if (!draggingId || draggingId === habitId) return
          event.preventDefault()
          setDragOverId(habitId)
        },
        onDragOver: (event: DragEvent<HTMLElement>) => {
          if (!draggingId || draggingId === habitId) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
          if (dragOverId !== habitId) setDragOverId(habitId)
        },
        onDrop: (event: DragEvent<HTMLElement>) => {
          event.preventDefault()
          const activeId = draggingId || event.dataTransfer.getData('text/plain')
          if (activeId && activeId !== habitId) onReorder(activeId, habitId, visibleIds)
          clearDrag()
        },
      },
      handleProps: {
        type: 'button',
        draggable: true,
        onDragStart: (event: DragEvent<HTMLButtonElement>) => {
          setDraggingId(habitId)
          setDragOverId(null)
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', habitId)
        },
        onDragEnd: clearDrag,
      },
      isDragging: draggingId === habitId,
      isDragOver: dragOverId === habitId && draggingId !== habitId,
      canMoveUp: index > 0,
      canMoveDown: index >= 0 && index < visibleIds.length - 1,
      moveUp: () => index > 0 && onReorder(habitId, visibleIds[index - 1], visibleIds),
      moveDown: () => index >= 0 && index < visibleIds.length - 1 && onReorder(habitId, visibleIds[index + 1], visibleIds),
    }
  }

  return { bindingsFor }
}
