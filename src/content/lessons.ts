import { curriculum, type LessonOutline, type UnitOutline } from './curriculum'
import type { ItemSource } from './schema'
import { unit1 } from './units/unit1'
import { unit2 } from './units/unit2'
import { unit3 } from './units/unit3'
import { unit4 } from './units/unit4'
import { unit5 } from './units/unit5'
import { unit6 } from './units/unit6'
import { unit7 } from './units/unit7'
import { unit8 } from './units/unit8'

/** Lesson id → item sources, for every lesson that has content. */
export const LESSON_CONTENT: Record<string, ItemSource[]> = {
  ...unit1,
  ...unit2,
  ...unit3,
  ...unit4,
  ...unit5,
  ...unit6,
  ...unit7,
  ...unit8,
}

export interface LessonRef {
  unit: UnitOutline
  lesson: LessonOutline
  sources: ItemSource[] | undefined
}

export function findLesson(lessonId: string): LessonRef | undefined {
  for (const unit of curriculum) {
    const lesson = unit.lessons.find((l) => l.id === lessonId)
    if (lesson) return { unit, lesson, sources: LESSON_CONTENT[lessonId] }
  }
  return undefined
}

/** Every lesson in path order (only units marked available). */
export const allLessons = (): LessonOutline[] => curriculum.filter((u) => u.available).flatMap((u) => u.lessons)
