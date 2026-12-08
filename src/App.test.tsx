// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { App } from './App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App shell', () => {
  it('shows the learning path with the three MVP units', () => {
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
    expect(screen.getByRole('heading', { name: 'Practice League' })).toBeInTheDocument()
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
