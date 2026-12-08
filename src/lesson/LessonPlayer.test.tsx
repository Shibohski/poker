// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { LessonItem } from '../content/schema'
import { LessonPlayer } from './LessonPlayer'

const items: LessonItem[] = [
  { kind: 'tip', id: 't', title: 'Hello tip', body: 'Body' },
  {
    kind: 'multipleChoice',
    id: 'q',
    concepts: ['x'],
    prompt: 'Pick yes',
    options: [{ text: 'yes' }, { text: 'no' }],
    answer: 0,
    explanation: 'Because.',
  },
]

describe('LessonPlayer', () => {
  it('tip → wrong answer → retry → complete', async () => {
    const user = userEvent.setup()
    const onComplete = vi.fn()
    const onAttempt = vi.fn()
    render(<LessonPlayer items={items} onQuit={() => {}} onComplete={onComplete} onAttempt={onAttempt} />)

    expect(screen.getByRole('heading', { name: 'Hello tip' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    const check = screen.getByRole('button', { name: 'Check' })
    expect(check).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'no' }))
    await user.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByText('Not quite')).toBeInTheDocument()
    expect(screen.getByText('Because.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    // Re-asked
    await user.click(screen.getByRole('button', { name: 'yes' }))
    await user.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByTestId('feedback')).toHaveAttribute('data-correct', 'true')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(onAttempt).toHaveBeenCalledTimes(2)
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ accuracy: 0, mistakes: 1, exercises: 1 }))
  })

  it('asks before quitting', async () => {
    const user = userEvent.setup()
    const onQuit = vi.fn()
    render(<LessonPlayer items={items} onQuit={onQuit} onComplete={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Quit lesson' }))
    await user.click(screen.getByRole('button', { name: 'Keep learning' }))
    expect(onQuit).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Quit lesson' }))
    await user.click(screen.getAllByRole('button', { name: 'Quit lesson' })[1])
    expect(onQuit).toHaveBeenCalled()
  })
})
