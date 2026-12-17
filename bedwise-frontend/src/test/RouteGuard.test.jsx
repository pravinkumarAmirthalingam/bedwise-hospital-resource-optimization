import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../context/useAuth', () => ({
  useAuth: vi.fn(),
}))

import { useAuth } from '../context/useAuth'

function Guard({ role }) {
  const { user, isSuperAdmin, isHospitalAdmin } = useAuth()
  if (!user) return <div>login</div>
  if (role === 'SUPER_ADMIN' && !isSuperAdmin) return <div>403</div>
  if (role === 'HOSPITAL_ADMIN' && !isHospitalAdmin) return <div>403</div>
  return <div>allowed</div>
}

describe('route role guards', () => {
  beforeEach(() => vi.clearAllMocks())

  it('requires authentication', () => {
    useAuth.mockReturnValue({ user: null, isSuperAdmin: false, isHospitalAdmin: false })
    render(<MemoryRouter><Guard role="HOSPITAL_ADMIN" /></MemoryRouter>)
    expect(screen.getByText('login')).toBeInTheDocument()
  })

  it('allows a hospital admin into hospital routes', () => {
    useAuth.mockReturnValue({ user: { username: 'hospitaladmin' }, isSuperAdmin: false, isHospitalAdmin: true })
    render(<MemoryRouter><Guard role="HOSPITAL_ADMIN" /></MemoryRouter>)
    expect(screen.getByText('allowed')).toBeInTheDocument()
  })

  it('blocks a hospital admin from super routes', () => {
    useAuth.mockReturnValue({ user: { username: 'hospitaladmin' }, isSuperAdmin: false, isHospitalAdmin: true })
    render(<MemoryRouter><Guard role="SUPER_ADMIN" /></MemoryRouter>)
    expect(screen.getByText('403')).toBeInTheDocument()
  })

  it('keeps a public user outside staff routes', () => {
    useAuth.mockReturnValue({
      user: { username: 'publicuser', role: 'PUBLIC_USER' },
      isSuperAdmin: false,
      isHospitalAdmin: false,
      isPublicUser: true,
    })
    render(<MemoryRouter><Guard role="HOSPITAL_ADMIN" /></MemoryRouter>)
    expect(screen.getByText('403')).toBeInTheDocument()
  })
})
