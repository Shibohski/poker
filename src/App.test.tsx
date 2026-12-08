// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { newProgress } from './game/progress'
import { useProgressStore } from './store/progressStore'

const onboarded = () => ({ ...newProgress(), onboarded: true })
const done = { completions: 1, bestAccuracy: 1, lastCompletedAt: 0 }

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App shell', () => {
  beforeEach(() => useProgressStore.setState({ progress: onboarded() }))

  it('sends first-time visitors to onboarding', async () => {
    useProgressStore.setState({ progress: newProgress() })
    const user = userEvent.setup()
    renderAt('/')
    expect(screen.getByRole('heading', { name: "Hi, I'm Bandit!" })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: "Let's go" }))
    await user.click(screen.getByRole('button', { name: /Serious/ }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.click(screen.getByRole('button', { name: 'Start learning' }))
    expect(screen.getByRole('heading', { name: 'Hand Rankings' })).toBeInTheDocument()
    expect(useProgressStore.getState().progress.settings.dailyGoalXp).toBe(30)
  })

  it('completed lessons become replayable and the next one opens', () => {
    useProgressStore.setState({ progress: { ...onboarded(), lessons: { u1l1: done, u1l2: done } } })
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Replay lesson: The ladder' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /^Start lesson/ })).toHaveLength(1)
    expect(screen.getByRole('link', { name: /^Start lesson/ })).toHaveAttribute('href', '/lesson/u1l3')
  })

  it('blocks a lesson when out of hearts, and unlimited hearts unblocks it', async () => {
    useProgressStore.setState({ progress: { ...onboarded(), hearts: { count: 0, lastRefillAt: Date.now() } } })
    const user = userEvent.setup()
    renderAt('/lesson/u1l1')
    expect(screen.getByRole('heading', { name: 'Out of hearts' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Turn on unlimited hearts' }))
    expect(screen.queryByRole('heading', { name: 'Out of hearts' })).not.toBeInTheDocument()
    expect(useProgressStore.getState().progress.settings.heartsEnabled).toBe(false)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('the top-bar hearts open a sheet that toggles unlimited hearts', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await user.click(screen.getByRole('button', { name: '5 hearts' }))
    const toggle = screen.getByRole('switch', { name: /Unlimited hearts/ })
    expect(toggle).not.toBeChecked()
    await user.click(toggle)
    expect(useProgressStore.getState().progress.settings.heartsEnabled).toBe(false)
    expect(screen.getByRole('button', { name: 'Unlimited hearts' })).toHaveTextContent('∞')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
  it('shows the learning path with its units', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: 'Hand Rankings' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Positions & Betting' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Starting Hands' })).toBeInTheDocument()
  })

  it('only the first lesson is startable before any progress exists', () => {
    renderAt('/')
    const startLinks = screen.getAllByRole('link', { name: /^Start lesson/ })
    expect(startLinks).toHaveLength(1)
    expect(startLinks[0]).toHaveAccessibleName('Start lesson: The ladder')
  })

  it('navigates between tabs', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await user.click(screen.getByRole('link', { name: 'League' }))
    expect(screen.getByRole('heading', { name: 'Penny League' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Practice' }))
    expect(screen.getByRole('heading', { name: 'Practice' })).toBeInTheDocument()
  })

  it('opens a lesson full-screen without the tab bar', () => {
    renderAt('/lesson/u1l1')
    expect(screen.getByRole('heading', { name: 'The ladder' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })

  it('shows a friendly 404', () => {
    renderAt('/nope')
    expect(screen.getByRole('heading', { name: 'Misdeal!' })).toBeInTheDocument()
  })
})
