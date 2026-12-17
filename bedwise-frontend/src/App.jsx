import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import PublicLayout from './layouts/PublicLayout'
import StaffLayout from './layouts/StaffLayout'
import ConnectionBanner from './components/ConnectionBanner'
import NotFoundPage from './pages/NotFoundPage'

const PublicHome = lazy(() => import('./pages/PublicHome'))
const HospitalDirectory = lazy(() => import('./pages/HospitalDirectory'))
const HospitalDetail = lazy(() => import('./pages/HospitalDetail'))
const Login = lazy(() => import('./pages/Login'))
const HospitalDashboard = lazy(() => import('./pages/admin/Dashboard'))
const HospitalBeds = lazy(() => import('./pages/admin/Beds'))
const HospitalAdmissions = lazy(() => import('./pages/admin/Admissions'))
const SuperOverview = lazy(() => import('./pages/super/Overview'))
const SuperHospitals = lazy(() => import('./pages/super/Hospitals'))

function ProtectedRoute({ role }) {
  const { user, isSuperAdmin, isHospitalAdmin } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role === 'SUPER_ADMIN' && !isSuperAdmin) return <Navigate to="/403" replace />
  if (role === 'HOSPITAL_ADMIN' && !isHospitalAdmin) return <Navigate to="/403" replace />
  return <Outlet />
}

function PageLoader() {
  return <div className="app-loader" role="status"><span className="spinner" />Loading…</div>
}

export default function App() {
  return (
    <>
      <ConnectionBanner />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<PublicHome />} />
            <Route path="/hospitals" element={<HospitalDirectory />} />
            <Route path="/hospitals/:id" element={<HospitalDetail />} />
            <Route path="/login" element={<Login />} />
          </Route>

          <Route element={<ProtectedRoute role="HOSPITAL_ADMIN" />}>
            <Route element={<StaffLayout />}>
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={<HospitalDashboard />} />
              <Route path="/admin/beds" element={<HospitalBeds />} />
              <Route path="/admin/admissions" element={<HospitalAdmissions />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute role="SUPER_ADMIN" />}>
            <Route element={<StaffLayout />}>
              <Route path="/super" element={<Navigate to="/super/overview" replace />} />
              <Route path="/super/overview" element={<SuperOverview />} />
              <Route path="/super/hospitals" element={<SuperHospitals />} />
            </Route>
          </Route>

          <Route path="/403" element={<NotFoundPage code="403" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  )
}
