import { allLessons } from '../content/lessons'
import type { UnitOutline } from '../content/curriculum'
import type { LessonRecord } from './progress'

export type NodeStatus = 'done' | 'current' | 'locked'

/** Lessons unlock in order: completed ones are done, the first incomplete one is current. */
export function lessonStatuses(records: Record<string, LessonRecord>): Record<string, NodeStatus> {
  const out: Record<string, NodeStatus> = {}
  let currentAssigned = false
  for (const lesson of allLessons()) {
    if (records[lesson.id]?.completions) out[lesson.id] = 'done'
    else if (!currentAssigned) {
      out[lesson.id] = 'current'
      currentAssigned = true
    } else out[lesson.id] = 'locked'
  }
  return out
}

export function unitStatus(unit: UnitOutline, statuses: Record<string, NodeStatus>): NodeStatus {
  const s = unit.lessons.map((l) => statuses[l.id])
  if (s.every((x) => x === 'done')) return 'done'
  if (s.every((x) => x === 'locked')) return 'locked'
  return 'current'
}

/** "3h 12m", "12m", "<1m" */
export function formatCountdown(ms: number): string {
  const minutes = Math.ceil(ms / 60_000)
  if (minutes < 1) return '<1m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h ? `${h}h ${m}m` : `${m}m`
}
