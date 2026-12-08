import type { Exercise } from '../content/schema'
import type { ExerciseViewProps } from './common'
import { BuildHandView, HandVsHandView, PickBestHandView } from './HandExercises'
import { MultipleChoiceView } from './MultipleChoiceView'
import { SortView } from './SortView'
import { ActionDecisionView, PickSeatView, RangeCellsView } from './TableExercises'

/** Renders any exercise kind. */
export function ExerciseView(props: ExerciseViewProps<Exercise>) {
  const e = props.exercise
  switch (e.kind) {
    case 'multipleChoice':
      return <MultipleChoiceView {...props} exercise={e} />
    case 'pickBestHand':
      return <PickBestHandView {...props} exercise={e} />
    case 'handVsHand':
      return <HandVsHandView {...props} exercise={e} />
    case 'buildHand':
      return <BuildHandView {...props} exercise={e} />
    case 'actionDecision':
      return <ActionDecisionView {...props} exercise={e} />
    case 'pickSeat':
      return <PickSeatView {...props} exercise={e} />
    case 'sort':
      return <SortView {...props} exercise={e} />
    case 'rangeCells':
      return <RangeCellsView {...props} exercise={e} />
  }
}
