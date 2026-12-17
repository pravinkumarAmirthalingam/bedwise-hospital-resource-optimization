import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createAdmission, dischargeAdmission, getAdmissions } from '../../api/admissions'
import { getBeds } from '../../api/beds'
import { createPatient, getPatients } from '../../api/patients'
import { EmptyState, ErrorState, Skeleton } from '../../components/States'

const patientSchema = z.object({
  name: z.string().trim().min(1, 'Enter a patient name'),
  age: z.coerce.number().int().min(0).max(150, 'Enter a valid age'),
  gender: z.enum(['Male', 'Female', 'Other']),
  condition: z.string().trim().optional(),
})

export default function Admissions() {
  const [params, setParams] = useSearchParams()
  const [showNew, setShowNew] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState('')
  const [selectedBed, setSelectedBed] = useState('')
  const [toast, setToast] = useState('')
  const queryClient = useQueryClient()
  const admissionsQuery = useQuery({ queryKey: ['admissions'], queryFn: getAdmissions, refetchInterval: 30_000 })
  const patientsQuery = useQuery({ queryKey: ['patients'], queryFn: getPatients })
  const bedsQuery = useQuery({ queryKey: ['beds'], queryFn: getBeds })
  const patientForm = useForm({ resolver: zodResolver(patientSchema), defaultValues: { name: '', age: '', gender: 'Male', condition: '' } })

  const dischargeMutation = useMutation({
    mutationFn: dischargeAdmission,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admissions'] }); queryClient.invalidateQueries({ queryKey: ['beds'] }); setToast('Patient discharged') },
  })
  const patientMutation = useMutation({
    mutationFn: createPatient,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['patients'] }),
  })
  const admissionMutation = useMutation({
    mutationFn: ({ patientId, bedId }) => createAdmission(patientId, bedId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admissions'] })
      queryClient.invalidateQueries({ queryKey: ['beds'] })
      setShowNew(false)
      setSelectedPatient('')
      setSelectedBed('')
      setToast('Patient admitted')
    },
  })

  const search = params.get('q') || ''
  const status = params.get('status') || 'ALL'
  const filtered = useMemo(() => (admissionsQuery.data || []).filter(admission => {
    const matchesSearch = !search || `${admission.patient?.name || ''} ${admission.id} ${admission.bed?.id || ''}`.toLowerCase().includes(search.toLowerCase())
    const state = admission.status?.toUpperCase()
    return matchesSearch && (status === 'ALL' || (status === 'ACTIVE' ? state === 'ACTIVE' : state === 'DISCHARGED'))
  }), [admissionsQuery.data, search, status])

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (!value || value === 'ALL') next.delete(key)
    else next.set(key, value)
    setParams(next)
  }

  async function submitNewPatient(values) {
    const patient = await patientMutation.mutateAsync(values)
    setSelectedPatient(String(patient.id))
  }

  function submitAdmission(event) {
    event.preventDefault()
    if (!selectedPatient || !selectedBed) return
    admissionMutation.mutate({ patientId: Number(selectedPatient), bedId: Number(selectedBed) })
  }

  if (admissionsQuery.isLoading) return <div className="page"><Skeleton /></div>
  if (admissionsQuery.isError) return <div className="page"><ErrorState message="Could not load admissions." onRetry={() => admissionsQuery.refetch()} /></div>

  const availableBeds = (bedsQuery.data || []).filter(bed => bed.status?.toUpperCase() === 'AVAILABLE')
  const patients = patientsQuery.data || []

  return (
    <div className="page">
      <div className="page-heading"><div><span className="eyebrow">Own hospital</span><h1>Patients & admissions</h1></div><button className="primary-button" type="button" onClick={() => setShowNew(true)}>New admission</button></div>
      {toast && <div className="toast" role="status">{toast}<button type="button" onClick={() => setToast('')} aria-label="Dismiss">×</button></div>}
      <div className="filter-bar">
        <label><span className="sr-only">Search admissions</span><input value={search} onChange={event => setFilter('q', event.target.value)} placeholder="Search patient or admission" /></label>
        <label><span className="sr-only">Admission status</span><select value={status} onChange={event => setFilter('status', event.target.value)}><option>ALL</option><option value="ACTIVE">In-ward</option><option value="DISCHARGED">Discharged</option></select></label>
      </div>
      {filtered.length === 0 ? <EmptyState title="No admissions match" message="Change the filters or create a new admission." action="New admission" onAction={() => setShowNew(true)} /> : (
        <div className="table-wrap content-card"><table><thead><tr><th>Patient</th><th>Bed</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
          {filtered.map(admission => (
            <tr key={admission.id}><td>{admission.patient?.name || 'Unknown patient'}<small>Admission #{admission.id}</small></td><td>#{admission.bed?.id}</td><td><span className={`status status-${admission.status?.toLowerCase()}`}>{admission.status === 'ACTIVE' ? 'In-ward' : admission.status}</span></td><td>{admission.status === 'ACTIVE' && <button className="danger-text" type="button" disabled={dischargeMutation.isPending} onClick={() => dischargeMutation.mutate(admission.id)}>Discharge</button>}</td></tr>
          ))}
        </tbody></table></div>
      )}

      {showNew && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setShowNew(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="admission-title">
            <div className="modal-heading"><h2 id="admission-title">New admission</h2><button type="button" onClick={() => setShowNew(false)} aria-label="Close">×</button></div>
            <div className="admission-columns">
              <section>
                <h3>Create patient</h3>
                <form onSubmit={patientForm.handleSubmit(submitNewPatient)}>
                  <label><span>Full name</span><input {...patientForm.register('name')} disabled={patientMutation.isPending} />{patientForm.formState.errors.name && <small className="field-error">{patientForm.formState.errors.name.message}</small>}</label>
                  <label><span>Age</span><input type="number" min="0" max="150" {...patientForm.register('age')} disabled={patientMutation.isPending} />{patientForm.formState.errors.age && <small className="field-error">{patientForm.formState.errors.age.message}</small>}</label>
                  <label><span>Gender</span><select {...patientForm.register('gender')}><option>Male</option><option>Female</option><option>Other</option></select></label>
                  <label><span>Condition</span><input {...patientForm.register('condition')} /></label>
                  <button className="secondary-button" type="submit" disabled={patientMutation.isPending}>{patientMutation.isPending ? 'Creating…' : 'Create & select patient'}</button>
                </form>
              </section>
              <section>
                <h3>Assign bed</h3>
                <label><span>Existing patient</span><select value={selectedPatient} onChange={event => setSelectedPatient(event.target.value)}><option value="">Choose patient</option>{patients.map(patient => <option value={patient.id} key={patient.id}>{patient.name}</option>)}</select></label>
                <label><span>Available bed</span><select value={selectedBed} onChange={event => setSelectedBed(event.target.value)}><option value="">Choose bed</option>{availableBeds.map(bed => <option value={bed.id} key={bed.id}>Bed #{bed.id} · {bed.type}</option>)}</select></label>
                {availableBeds.length === 0 && <p className="field-error">No available beds.</p>}
              </section>
            </div>
            {admissionMutation.isError && <div className="form-error">The admission could not be created.</div>}
            <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setShowNew(false)}>Cancel</button><button className="primary-button" type="button" disabled={!selectedPatient || !selectedBed || admissionMutation.isPending} onClick={submitAdmission}>{admissionMutation.isPending ? 'Admitting…' : 'Admit patient'}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
