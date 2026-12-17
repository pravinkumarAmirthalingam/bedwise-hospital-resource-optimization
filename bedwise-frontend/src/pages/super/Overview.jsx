import { useQuery } from '@tanstack/react-query'
import { Building2, BedDouble, CheckCircle2 } from 'lucide-react'
import { getHospitals } from '../../api/hospitals'
import { getBeds } from '../../api/beds'
import { Skeleton, ErrorState, EmptyState } from '../../components/States'

export default function Overview() {
  const hospitalsQuery = useQuery({ queryKey: ['hospitals'], queryFn: getHospitals, refetchInterval: 30_000 })
  const bedsQuery = useQuery({ queryKey: ['beds'], queryFn: getBeds, refetchInterval: 30_000 })

  if (hospitalsQuery.isLoading || bedsQuery.isLoading) return <div className="page"><Skeleton rows={4} /></div>
  if (hospitalsQuery.isError || bedsQuery.isError) return <div className="page"><ErrorState message="Could not load network capacity." onRetry={() => { hospitalsQuery.refetch(); bedsQuery.refetch() }} /></div>

  const hospitals = hospitalsQuery.data || []
  const beds = bedsQuery.data || []
  const available = beds.filter(bed => bed.status?.toUpperCase() === 'AVAILABLE').length

  if (hospitals.length === 0) return <div className="page"><EmptyState title="No hospitals onboarded" message="Add the first hospital to start building the network." /></div>

  return (
    <div className="page">
      <div className="page-heading"><div><span className="eyebrow">Platform</span><h1>Overview</h1></div></div>
      <div className="stat-grid">
        <article className="stat-card"><Building2 size={18} /><span>Hospitals</span><strong>{hospitals.length}</strong></article>
        <article className="stat-card"><BedDouble size={18} /><span>Total beds</span><strong>{beds.length}</strong></article>
        <article className="stat-card"><CheckCircle2 size={18} /><span>Available beds</span><strong>{available}</strong></article>
      </div>
    </div>
  )
}
