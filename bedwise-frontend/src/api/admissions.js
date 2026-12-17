import api from './axios'

export const getAdmissions = ()              => api.get('/api/admissions').then(r => r.data)
export const getAdmissionById = (id)         => api.get(`/api/admissions/${id}`).then(r => r.data)
export const createAdmission = (patientId, bedId) => {
  const payload = buildAdmissionPayload(patientId, bedId)
  return api.post('/api/admissions', payload).then(r => r.data)
}
export const dischargeAdmission = (id)       => api.patch(`/api/admissions/${id}/discharge`).then(r => r.data)

export function buildAdmissionPayload(patientId, bedId) {
  if (!Number.isInteger(patientId) || patientId < 1) throw new Error('A valid patient is required')
  if (!Number.isInteger(bedId) || bedId < 1) throw new Error('A valid bed is required')
  return { patientId, bedId }
}
