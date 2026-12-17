import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'

export default function NotFoundPage({ code = '404' }) {
  const forbidden = code === '403'
  return (
    <main className="error-page">
      <ShieldAlert size={32} />
      <h1>{forbidden ? 'Access denied' : 'Page not found'}</h1>
      <p>{forbidden ? 'This account cannot open that area.' : 'The page you requested does not exist.'}</p>
      <Link className="primary-button" to="/">Go to homepage</Link>
    </main>
  )
}
