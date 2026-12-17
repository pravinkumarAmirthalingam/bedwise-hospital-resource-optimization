import { useState, useCallback, useEffect, useRef } from 'react'
import { axiosInstance, setAuthHeader, clearAuthHeader } from '../api/axios'
import { AuthContext } from './authContextValue'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const credentialsRef = useRef(null)

  const login = useCallback(async (username, password) => {
    setAuthHeader(username, password)
    try {
      const { data } = await axiosInstance.get('/api/me')
      const userData = {
        id: data.id,
        username: data.username,
        role: data.role,
        hospitalId: data.hospitalId,
        hospitalName: data.hospitalName,
      }
      credentialsRef.current = { username, password }
      setUser(userData)
      return { ok: true, role: userData.role }
    } catch (err) {
      clearAuthHeader()
      credentialsRef.current = null
      const message =
        err.response?.status === 401
          ? 'Invalid username or password.'
          : err.response?.status === 403
          ? 'Access denied for this role.'
          : 'Cannot reach server. Is the backend running?'
      return { ok: false, message }
    }
  }, [])

  const logout = useCallback(() => {
    clearAuthHeader()
    credentialsRef.current = null
    setUser(null)
  }, [])

  useEffect(() => {
    function handleExpiredSession() {
      logout()
    }
    window.addEventListener('bedwise:auth-expired', handleExpiredSession)
    return () => window.removeEventListener('bedwise:auth-expired', handleExpiredSession)
  }, [logout])

  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const isHospitalAdmin = user?.role === 'HOSPITAL_ADMIN'
  const isPublicUser = user?.role === 'PUBLIC_USER'

  return (
    <AuthContext.Provider value={{ user, login, logout, isSuperAdmin, isHospitalAdmin, isPublicUser }}>
      {children}
    </AuthContext.Provider>
  )
}


