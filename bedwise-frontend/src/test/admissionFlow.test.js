import { describe, expect, it } from 'vitest'
import { buildAdmissionPayload } from '../api/admissions'

describe('admission flow payload', () => {
  it('creates an admission payload only with valid IDs', () => {
    expect(buildAdmissionPayload(12, 34)).toEqual({ patientId: 12, bedId: 34 })
  })

  it('rejects missing patient or bed selections', () => {
    expect(() => buildAdmissionPayload(0, 34)).toThrow('patient')
    expect(() => buildAdmissionPayload(12, 0)).toThrow('bed')
  })
})
