import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createBed, deleteBed, getBeds } from '../../api/beds'
import { EmptyState, ErrorState, Skeleton } from '../../components/States'

const bedSchema = z.object({
  type: z.string().trim().min(1, 'Enter a bed type'),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE']),
  hospitalId: z.string().optional(),
})

export default function Beds() {
  const [params, setParams] = useSearchParams()
  const [showAdd, setShowAdd] = useState(false)
  const [toast, setToast] = useState('')
  const queryClient = useQueryClient()
  const bedsQuery = useQuery({ queryKey: ['beds'], queryFn: getBeds, refetchInterval: 30_000 })
  const createMutation = useMutation({
    mutationFn: data => createBed(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['beds'] }); setShowAdd(false); setToast('Bed added') },
  })
  const deleteMutation = useMutation({
    mutationFn: deleteBed,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['beds'] }); setToast('Bed removed') },
  })
  const form = useForm({ resolver: zodResolver(bedSchema), defaultValues: { type: '', status: 'AVAILABLE' } })

  const search = params.get('q') || ''
  const type = params.get('type') || 'ALL'
  const status = params.get('status') || 'ALL'
  const types = useMemo(() => ['ALL', ...new Set((bedsQuery.data || []).map(bed => bed.type).filter(Boolean))], [bedsQuery.data])
  const filtered = useMemo(() => (bedsQuery.data || []).filter(bed => {
    const matchesSearch = !search || `${bed.id} ${bed.type} ${bed.hospital?.name || ''}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (type === 'ALL' || bed.type === type) && (status === 'ALL' || bed.status?.toUpperCase() === status)
  }), [bedsQuery.data, search, type, status])

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (!value || value === 'ALL') next.delete(key)
    else next.set(key, value)
    setParams(next)
  }

  function submitBed(values) {
    const payload = { type: values.type, status: values.status }
    createMutation.mutate(payload)
  }

  function removeBed(bed) {
    if (window.confirm(`Remove Bed #${bed.id}? This cannot be undone.`)) deleteMutation.mutate(bed.id)
  }

  return (
    <div className="page">
      <div className="page-heading"><div><span className="eyebrow">Own hospital</span><h1>Beds</h1></div><button className="primary-button" type="button" onClick={() => setShowAdd(true)}>Add bed</button></div>
      {toast && <div className="toast" role="status">{toast}<button type="button" onClick={() => setToast('')} aria-label="Dismiss">×</button></div>}
      {bedsQuery.isLoading && <Skeleton />}
      {bedsQuery.isError && <ErrorState message="Could not load beds." onRetry={() => bedsQuery.refetch()} />}
      {!bedsQuery.isLoading && !bedsQuery.isError && (
        <>
          <div className="filter-bar">
            <label><span className="sr-only">Search beds</span><input value={search} onChange={event => setFilter('q', event.target.value)} placeholder="Search beds" /></label>
            <label><span className="sr-only">Bed type</span><select value={type} onChange={event => setFilter('type', event.target.value)}>{types.map(value => <option key={value}>{value}</option>)}</select></label>
            <label><span className="sr-only">Status</span><select value={status} onChange={event => setFilter('status', event.target.value)}>{['ALL','AVAILABLE','OCCUPIED','RESERVED','MAINTENANCE'].map(value => <option key={value}>{value}</option>)}</select></label>
          </div>
          {filtered.length === 0 ? <EmptyState title="No beds match" message="Change the filters or add a bed." action="Add bed" onAction={() => setShowAdd(true)} /> : (
            <div className="table-wrap content-card"><table><thead><tr><th>Bed</th><th>Type</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
              {filtered.map(bed => (
                <tr key={bed.id}><td>Bed #{bed.id}</td><td>{bed.type || 'General'}</td><td><span className={`status status-${bed.status?.toLowerCase()}`}>{bed.status || 'Unknown'}</span></td><td><button className="danger-text" type="button" disabled={bed.status?.toUpperCase() === 'OCCUPIED' || deleteMutation.isPending} onClick={() => removeBed(bed)}>Remove</button></td></tr>
              ))}
            </tbody></table></div>
          )}
        </>
      )}

      {showAdd && (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setShowAdd(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-bed-title">
            <div className="modal-heading"><h2 id="add-bed-title">Add bed</h2><button type="button" onClick={() => setShowAdd(false)} aria-label="Close">×</button></div>
            <form onSubmit={form.handleSubmit(submitBed)}>
              <label><span>Bed type</span><input {...form.register('type')} placeholder="ICU, Emergency, General" disabled={createMutation.isPending} />{form.formState.errors.type && <small className="field-error">{form.formState.errors.type.message}</small>}</label>
              <label><span>Initial status</span><select {...form.register('status')} disabled={createMutation.isPending}><option>AVAILABLE</option><option>OCCUPIED</option><option>RESERVED</option><option>MAINTENANCE</option></select></label>
              {createMutation.isError && <div className="form-error">The bed could not be added.</div>}
              <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setShowAdd(false)}>Cancel</button><button className="primary-button" type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? 'Adding…' : 'Add bed'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
