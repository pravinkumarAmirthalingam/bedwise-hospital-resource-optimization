import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { BedDouble, CheckCircle2, Clock3, Wrench } from 'lucide-react'
import { getBeds } from '../../api/beds'
import { getAdmissions } from '../../api/admissions'
import { Skeleton, ErrorState, EmptyState } from '../../components/States'

export default function Dashboard() {
  const navigate = useNavigate()
  const bedsQuery = useQuery({ queryKey: ['beds'], queryFn: getBeds, refetchInterval: 30_000 })
  const admissionsQuery = useQuery({ queryKey: ['admissions'], queryFn: getAdmissions, refetchInterval: 30_000 })

  if (bedsQuery.isLoading || admissionsQuery.isLoading) return <div className="page"><Skeleton rows={4} /></div>
  if (bedsQuery.isError || admissionsQuery.isError) {
    return <div className="page"><ErrorState message="Could not refresh hospital operations." onRetry={() => { bedsQuery.refetch(); admissionsQuery.refetch() }} /></div>
  }

  const beds = bedsQuery.data || []
  const admissions = (admissionsQuery.data || []).sort((a, b) => new Date(b.admissionDate) - new Date(a.admissionDate))
  const count = status => beds.filter(bed => bed.status?.toUpperCase() === status).length
  const stats = [
    { label: 'Total beds', value: beds.length, icon: BedDouble },
    { label: 'Occupied', value: count('OCCUPIED'), icon: CheckCircle2 },
    { label: 'Available', value: count('AVAILABLE'), icon: CheckCircle2 },
    { label: 'Maintenance / hold', value: count('MAINTENANCE') + count('RESERVED'), icon: count('MAINTENANCE') ? Wrench : Clock3 },
  ]

  return (
    <div className="page">
      <div className="page-heading">
        <div><span className="eyebrow">Hospital operations</span><h1>Dashboard</h1></div>
        <div className="heading-actions">
          <button className="secondary-button" type="button" onClick={() => navigate('/admin/beds')}>Add bed</button>
          <button className="primary-button" type="button" onClick={() => navigate('/admin/admissions')}>Admit patient</button>
        </div>
      </div>
      {beds.length === 0 ? <EmptyState title="No beds yet" message="Add the first bed to start tracking capacity." action="Add a bed" onAction={() => navigate('/admin/beds')} /> : (
        <>
          <div className="stat-grid">
            {stats.map(({ label, value, icon: Icon }) => (
              <article className="stat-card" key={label}><Icon size={18} /><span>{label}</span><strong>{value}</strong></article>
            ))}
          </div>
          <section className="content-card">
            <div className="section-heading"><h2>Recent admissions</h2><button className="text-button" type="button" onClick={() => navigate('/admin/admissions')}>View all</button></div>
            {admissions.length === 0 ? <EmptyState title="No admissions" message="New admissions will appear here." /> : (
              <div className="table-wrap"><table><thead><tr><th>Patient</th><th>Bed</th><th>Status</th></tr></thead><tbody>
                {admissions.slice(0, 5).map(admission => (
                  <tr key={admission.id}><td>{admission.patient?.name || 'Unknown patient'}</td><td>#{admission.bed?.id}</td><td><span className={`status status-${admission.status?.toLowerCase()}`}>{admission.status}</span></td></tr>
                ))}
              </tbody></table></div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
