import api from './axios'

// This adapter intentionally exposes no patient data.
// Current SecurityConfig protects /api/hospitals/** and /api/beds/**,
// so public callers receive 401/403 until backend public read endpoints exist.
export async function getPublicHospitals() {
  try {
    const { data } = await api.get('/api/public/hospitals')
    return Array.isArray(data) ? data : []
  } catch (error) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      const publicGap = new Error('Public availability endpoints are not available')
      publicGap.code = 'PUBLIC_API_NOT_AVAILABLE'
      throw publicGap
    }
    throw error
  }
}

export async function getPublicHospital(id) {
  try {
    const { data } = await api.get(`/api/public/hospitals/${id}`)
    return {
      hospital: data,
      occupancy: {
        totalBeds: data.totalBeds,
        availableBeds: data.availableBeds,
        occupiedBeds: data.occupiedBeds,
      },
      bedTypes: data.bedTypes || [],
      checkedAt: data.checkedAt,
    }
  } catch (error) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      const publicGap = new Error('Public availability endpoints are not available')
      publicGap.code = 'PUBLIC_API_NOT_AVAILABLE'
      throw publicGap
    }
    throw error
  }
}
