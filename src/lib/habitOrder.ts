import type { Habit } from '../types'

function hasOrder(habit: Habit) {
  return typeof habit.order === 'number' && Number.isFinite(habit.order)
}

export function sortHabitsByOrder(habits: Habit[]): Habit[] {
  const fallbackOrder = habits
    .map((habit, originalIndex) => ({ habit, originalIndex }))
    .sort((a, b) => a.habit.createdAt.localeCompare(b.habit.createdAt) || a.originalIndex - b.originalIndex)

  return fallbackOrder
    .map(({ habit }, fallbackIndex) => ({ habit, fallbackIndex }))
    .sort((a, b) => {
      const aOrder = hasOrder(a.habit) ? a.habit.order! : a.fallbackIndex
      const bOrder = hasOrder(b.habit) ? b.habit.order! : b.fallbackIndex
      return aOrder - bOrder || a.fallbackIndex - b.fallbackIndex
    })
    .map(({ habit }) => habit)
}

export function reorderHabitSubset(habits: Habit[], visibleIds: string[], activeId: string, targetId: string): Habit[] {
  const ordered = sortHabitsByOrder(habits)
  const visibleSet = new Set(visibleIds)
  const visible = ordered.filter((habit) => visibleSet.has(habit.id))
  const fromIndex = visible.findIndex((habit) => habit.id === activeId)
  const toIndex = visible.findIndex((habit) => habit.id === targetId)

  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return ordered

  const reorderedVisible = [...visible]
  const [moved] = reorderedVisible.splice(fromIndex, 1)
  reorderedVisible.splice(toIndex, 0, moved)

  let visibleIndex = 0
  return ordered
    .map((habit) => visibleSet.has(habit.id) ? reorderedVisible[visibleIndex++] : habit)
    .map((habit, order) => ({ ...habit, order }))
}
