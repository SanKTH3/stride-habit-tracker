import type { HabitReorderBindings } from '../hooks/useHabitReorder'
import { Icon } from './Icon'

interface HabitReorderControlsProps extends Omit<HabitReorderBindings, 'itemProps' | 'isDragging' | 'isDragOver'> {
  habitName: string
  vertical?: boolean
}

export function HabitReorderControls({ habitName, vertical = false, handleProps, canMoveUp, canMoveDown, moveUp, moveDown }: HabitReorderControlsProps) {
  return (
    <div className={`habit-reorder-controls ${vertical ? 'habit-reorder-controls--vertical' : ''}`} aria-label={`Reorder ${habitName}`}>
      <button {...handleProps} className="icon-button reorder-handle" aria-label={`Drag ${habitName} to reorder`} title="Drag to reorder"><Icon name="grip" /></button>
      <button type="button" className="icon-button habit-move" onClick={moveUp} disabled={!canMoveUp} aria-label={`Move ${habitName} up`} title="Move up"><Icon name="arrow-up" /></button>
      <button type="button" className="icon-button habit-move" onClick={moveDown} disabled={!canMoveDown} aria-label={`Move ${habitName} down`} title="Move down"><Icon name="arrow-up" className="rotate-180" /></button>
    </div>
  )
}
