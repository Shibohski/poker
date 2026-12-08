import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { findLesson } from '../content/lessons'
import { buildItems } from '../lesson/build'
import { LessonComplete } from '../lesson/LessonComplete'
import { LessonPlayer, type LessonSummary } from '../lesson/LessonPlayer'
import { ComingSoon } from '../components/ComingSoon'
import { SpadeIcon } from '../components/icons'
import { buttonClass } from '../components/buttonClass'
import { NotFoundScreen } from './placeholders'

const randomSeed = () => Math.floor(Math.random() * 2 ** 31)

export function LessonScreen() {
  const { lessonId = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const ref = findLesson(lessonId)
  // ?seed=123 makes a lesson reproducible (used by end-to-end tests).
  const [seed] = useState(() => Number(params.get('seed')) || randomSeed())
  const sources = ref?.sources
  const items = useMemo(() => (sources ? buildItems(sources, seed) : []), [sources, seed])
  const [summary, setSummary] = useState<LessonSummary | null>(null)

  if (!ref) return <NotFoundScreen />

  if (!ref.sources) {
    return (
      <div className="mx-auto flex min-h-full max-w-md flex-col px-4 py-4">
        <div className="flex-1">
          <ComingSoon icon={<SpadeIcon size={40} />} title={ref.lesson.title} phase="Phase 4" items={['Lesson content for this unit is on its way.']} />
        </div>
        <Link to="/" className={buttonClass('primary', true)}>
          Back to path
        </Link>
      </div>
    )
  }

  if (summary) return <LessonComplete title={ref.lesson.title} summary={summary} onContinue={() => navigate('/')} />

  return <LessonPlayer items={items} onQuit={() => navigate('/')} onComplete={setSummary} />
}
