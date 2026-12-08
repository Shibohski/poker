import { Link } from 'react-router-dom'
import { buttonClass } from '../components/buttonClass'

export function NotFoundScreen() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-3xl font-black">Misdeal!</h1>
      <p className="mt-2 text-muted">That page isn&apos;t in the deck.</p>
      <Link to="/" className={buttonClass('primary', false, 'mt-6')}>
        Back to the table
      </Link>
    </div>
  )
}
