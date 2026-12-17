import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Activity, BedDouble, Building2, LayoutDashboard, LogOut, Users } from 'lucide-react'
import { useAuth } from '../context/useAuth'

export default function StaffLayout() {
  const { user, logout, isSuperAdmin } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  const items = isSuperAdmin
    ? [
        { to: '/super/overview', label: 'Overview', icon: LayoutDashboard },
        { to: '/super/hospitals', label: 'Hospitals', icon: Building2 },
      ]
    : [
        { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/admin/beds', label: 'Beds', icon: BedDouble },
        { to: '/admin/admissions', label: 'Patients', icon: Users },
      ]

  return (
    <div className="staff-shell">
      <aside className="staff-sidebar" aria-label="Staff navigation">
        <NavLink className="brand staff-brand" to={isSuperAdmin ? '/super/overview' : '/admin/dashboard'}>
          <span className="brand-mark"><Activity size={18} /></span>
          <span>Bedwise</span>
        </NavLink>
        {!isSuperAdmin && user?.hospitalName && (
          <div className="staff-hospital">
            <Building2 size={15} />
            <span>{user.hospitalName}</span>
          </div>
        )}
        <nav className="staff-nav">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `staff-nav-link${isActive ? ' active' : ''}`}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="staff-nav-link logout-button" type="button" onClick={handleLogout}>
          <LogOut size={18} /><span>Sign out</span>
        </button>
      </aside>
      <main className="staff-main" id="main-content">
        <header className="staff-mobile-header">
          <span className="staff-user">
            {user?.hospitalName ? `${user.hospitalName} · ` : ''}{user?.username}
          </span>
          <button type="button" onClick={handleLogout} aria-label="Sign out"><LogOut size={18} /></button>
        </header>
        <Outlet />
      </main>
    </div>
  )
}
