import { describe, expect, it, vi } from 'vitest'

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
  },
}))

import api from '../api/axios'
import { getPublicHospitals, getPublicHospital } from '../api/publicAvailability'

describe('public availability API adapter', () => {
  it('returns hospital records without patient data', async () => {
    api.get.mockResolvedValueOnce({
      data: [{
        id: 1,
        name: 'City General',
        location: 'Main Campus',
        phone: '+91-800',
        totalBeds: 3,
        availableBeds: 2,
        occupiedBeds: 1,
        bedTypes: [
          { type: 'ICU', available: 1, total: 2 },
          { type: 'General', available: 1, total: 1 },
        ],
        checkedAt: '2026-12-17T11:00:00Z',
      }],
    })
    const hospitals = await getPublicHospitals()
    expect(hospitals).toHaveLength(1)
    expect(hospitals[0]).toMatchObject({
      id: 1,
      name: 'City General',
      location: 'Main Campus',
      totalBeds: 3,
      availableBeds: 2,
    })
    expect(hospitals[0]).not.toHaveProperty('patient')
  })

  it('marks protected public endpoints as a backend gap', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 403 } })
    await expect(getPublicHospitals()).rejects.toMatchObject({ code: 'PUBLIC_API_NOT_AVAILABLE' })
  })

  it('loads a hospital and occupancy together', async () => {
    api.get
      .mockResolvedValueOnce({
        data: {
          id: 2,
          name: 'East Hospital',
          location: 'East Campus',
          totalBeds: 5,
          availableBeds: 4,
          occupiedBeds: 1,
          bedTypes: [
            { type: 'ICU', available: 1, total: 2 },
            { type: 'General', available: 3, total: 3 },
          ],
          checkedAt: '2026-12-17T11:00:00Z',
        },
      })
    await expect(getPublicHospital(2)).resolves.toMatchObject({
      hospital: { id: 2 },
      occupancy: { availableBeds: 4 },
    })
  })

  it('groups bed availability by bed type for hospital cards', async () => {
    api.get.mockResolvedValueOnce({
      data: [{
        id: 1,
        name: 'City General',
        location: 'Main Campus',
        totalBeds: 3,
        availableBeds: 2,
        bedTypes: [
          { type: 'ICU', available: 1, total: 2 },
          { type: 'General', available: 1, total: 1 },
        ],
      }],
    })

    const hospitals = await getPublicHospitals()
    expect(hospitals[0]).toMatchObject({
      name: 'City General',
      totalBeds: 3,
      availableBeds: 2,
    })
    expect(hospitals[0].bedTypes).toEqual(
      expect.arrayContaining([
        { type: 'ICU', available: 1, total: 2 },
        { type: 'General', available: 1, total: 1 },
      ])
    )
  })
})
