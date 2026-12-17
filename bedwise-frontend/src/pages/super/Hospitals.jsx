import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createHospital, deleteHospital, getHospitals, updateHospital } from '../../api/hospitals'
import { EmptyState, ErrorState, Skeleton } from '../../components/States'

const hospitalSchema = z.object({
  name: z.string().trim().min(1, 'Enter a hospital name'),
  location: z.string().trim().min(1, 'Enter a location'),
  phone: z.string().trim().min(1, 'Enter a phone number'),
})

export default function Hospitals() {
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [toast, setToast] = useState('')
  const queryClient = useQueryClient()
  const hospitalsQuery = useQuery({ queryKey: ['hospitals'], queryFn: getHospitals, refetchInterval: 30_000 })
  const createMutation = useMutation({ mutationFn: createHospital, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['hospitals'] }); setShowAdd(false); setToast('Hospital added') } })
  const updateMutation = useMutation({ mutationFn: ({ id, data }) => updateHospital(id, data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['hospitals'] }); setEditing(null); setToast('Hospital updated') } })
  const deleteMutation = useMutation({ mutationFn: deleteHospital, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['hospitals'] }); setToast('Hospital removed') } })
  const form = useForm({ resolver: zodResolver(hospitalSchema), defaultValues: { name: '', location: '', phone: '' } })
  const search = params.get('q') || ''
  const filtered = useMemo(
    () => (hospitalsQuery.data || []).filter(hospital =>
      `${hospital.name || ''} ${hospital.location || ''} ${hospital.phone || ''}`
        .toLowerCase()
        .includes(search.toLowerCase())
    ),
    [hospitalsQuery.data, search]
  )

  function openEdit(hospital) {
    setEditing(hospital)
    form.reset({ name: hospital.name || '', location: hospital.location || '', phone: hospital.phone || '' })
  }

  function submit(values) {
    if (editing) updateMutation.mutate({ id: editing.id, data: values })
    else createMutation.mutate(values)
  }

  function remove(hospital) {
    if (window.confirm(`Remove ${hospital.name}? This cannot be undone.`)) deleteMutation.mutate(hospital.id)
  }

  return (
    <div className="page">
      <div className="page-heading"><div><span className="eyebrow">Platform</span><h1>Hospitals</h1></div><button className="primary-button" type="button" onClick={() => { setEditing(null); form.reset({ name: '', location: '', phone: '' }); setShowAdd(true) }}>Add hospital</button></div>
      {toast && <div className="toast" role="status">{toast}<button type="button" onClick={() => setToast('')} aria-label="Dismiss">×</button></div>}
      {hospitalsQuery.isLoading && <Skeleton />}
      {hospitalsQuery.isError && <ErrorState message="Could not load hospitals." onRetry={() => hospitalsQuery.refetch()} />}
      {!hospitalsQuery.isLoading && !hospitalsQuery.isError && (
        <>
          <div className="filter-bar"><label><span className="sr-only">Search hospitals</span><input value={search} onChange={event => { const next = new URLSearchParams(params); if (event.target.value) next.set('q', event.target.value); else next.delete('q'); setParams(next) }} placeholder="Search hospitals" /></label></div>
          {filtered.length === 0 ? <EmptyState title="No hospitals found" message="Change the search or add a hospital." /> : (
            <div className="hospital-grid">
              {filtered.map(hospital => (
                <article className="hospital-card" key={hospital.id}>
                  <h3>{hospital.name}</h3>
                  <p>{hospital.location}</p>
                  {hospital.phone && <a className="meta" href={`tel:${hospital.phone}`}>{hospital.phone}</a>}
                  <div className="card-actions"><button className="secondary-button" type="button" onClick={() => openEdit(hospital)}>Edit</button><button className="danger-text" type="button" onClick={() => remove(hospital)}>Remove</button></div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
      <section className="backend-gap"><h2>Hospital administrator accounts</h2><p>Creating, resetting, disabling, and assigning hospital admin accounts is not supported by the permitted backend files. This area is intentionally not presented.</p></section>
      {(showAdd || editing) && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && (setShowAdd(false), setEditing(null))}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="hospital-title">
            <div className="modal-heading"><h2 id="hospital-title">{editing ? 'Edit hospital' : 'Add hospital'}</h2><button type="button" onClick={() => (setShowAdd(false), setEditing(null))} aria-label="Close">×</button></div>
            <form onSubmit={form.handleSubmit(submit)}>
              {(['name','location','phone']).map(field => (
                <label key={field}><span>{field[0].toUpperCase() + field.slice(1)}</span><input {...form.register(field)} />{form.formState.errors[field] && <small className="field-error">{form.formState.errors[field].message}</small>}</label>
              ))}
              <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => (setShowAdd(false), setEditing(null))}>Cancel</button><button className="primary-button" type="submit" disabled={createMutation.isPending || updateMutation.isPending}>{editing ? 'Save changes' : 'Add hospital'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
