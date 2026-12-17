import { Link, Outlet } from 'react-router-dom'
import { Activity, LogOut } from 'lucide-react'
import { useAuth } from '../context/useAuth'

export default function PublicLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Link className="brand" to="/" aria-label="Bedwise home">
            <span className="brand-mark"><Activity size={18} /></span>
            <span>Bedwise</span>
          </Link>
          <nav aria-label="Public navigation">
            {user?.role === 'PUBLIC_USER' ? (
              <button className="staff-link public-signout" type="button" onClick={logout}>
                <LogOut size={15} /> Sign out
              </button>
            ) : (
              <Link className="staff-link" to="/login">Staff login</Link>
            )}
          </nav>
        </div>
      </header>
      <main className="public-main"><Outlet /></main>
      <footer className="public-footer">
        <Link className="brand" to="/"><span className="brand-mark"><Activity size={16} /></span><span>Bedwise</span></Link>
        <Link className="staff-link" to="/login">Staff login</Link>
      </footer>
    </div>
  )
}
