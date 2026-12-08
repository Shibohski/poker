import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { SortItems } from '../content/schema'
import { type ExerciseViewProps, Prompt, SectionLabel } from './common'

function Row({
  id,
  text,
  index,
  count,
  state,
  onMove,
  locked,
}: {
  id: number
  text: string
  index: number
  count: number
  state: 'idle' | 'correct' | 'wrong'
  onMove: (from: number, to: number) => void
  locked: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: locked })
  const colors = { idle: 'border-line bg-surface', correct: 'border-felt bg-felt-soft', wrong: 'border-coral bg-coral-soft' }[state]
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 rounded-2xl border-2 border-b-4 py-1.5 pr-1.5 pl-2 font-bold ${colors} ${isDragging ? 'z-10 shadow-lg' : ''}`}
      data-testid="sort-row"
    >
      <span
        {...attributes}
        {...listeners}
        aria-label={`Drag ${text}`}
        className={`grid size-9 shrink-0 touch-none place-items-center rounded-xl text-muted ${locked ? '' : 'cursor-grab active:cursor-grabbing'}`}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor">
          {[3, 8, 13].flatMap((y) => [5, 11].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" />))}
        </svg>
      </span>
      <span className="flex-1">{text}</span>
      {!locked && (
        <span className="flex gap-1">
          <button
            type="button"
            aria-label={`Move ${text} up`}
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
            className="grid size-9 place-items-center rounded-xl border-2 border-line text-lg font-black disabled:opacity-30"
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={`Move ${text} down`}
            disabled={index === count - 1}
            onClick={() => onMove(index, index + 1)}
            className="grid size-9 place-items-center rounded-xl border-2 border-line text-lg font-black disabled:opacity-30"
          >
            ↓
          </button>
        </span>
      )}
    </li>
  )
}

/** Drag rows into order, or use the arrow buttons (works with any input, and screen readers). */
export function SortView({ exercise: e, answer, onAnswer, reveal }: ExerciseViewProps<SortItems>) {
  const order = (Array.isArray(answer) ? answer : (e.start ?? e.items.map((_, i) => i))) as number[]
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const move = (from: number, to: number) => onAnswer(arrayMove(order, from, to))
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) move(order.indexOf(Number(active.id)), order.indexOf(Number(over.id)))
  }
  return (
    <div className="space-y-4">
      <Prompt>{e.prompt}</Prompt>
      <SectionLabel>{e.topLabel}</SectionLabel>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className="space-y-2" aria-label="Items to sort">
            {order.map((id, i) => (
              <Row
                key={id}
                id={id}
                text={e.items[id]}
                index={i}
                count={order.length}
                onMove={move}
                locked={Boolean(reveal)}
                state={reveal ? (id === i ? 'correct' : 'wrong') : 'idle'}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <SectionLabel>{e.bottomLabel}</SectionLabel>
    </div>
  )
}
