import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Building2, MapPin, Phone } from 'lucide-react'
import { getPublicHospital } from '../api/publicAvailability'
import { EmptyState, ErrorState, Skeleton } from '../components/States'

export default function HospitalDetail() {
  const { id } = useParams()
  const query = useQuery({
    queryKey: ['public', 'hospital', id],
    queryFn: () => getPublicHospital(id),
    refetchInterval: 30_000,
  })

  return (
    <main className="detail-page">
      <Link className="back-link" to="/hospitals"><ArrowLeft size={16} />All hospitals</Link>
      {query.isLoading && <Skeleton rows={2} />}
      {query.isError && (
        query.error.code === 'PUBLIC_API_NOT_AVAILABLE'
          ? <EmptyState title="Live hospital details are not public" message="The backend protects hospital and bed endpoints. Public read-only endpoints are needed." />
          : <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      )}
      {query.data && (
        <>
          <section className="detail-hero">
            <div className="hospital-card-icon"><Building2 size={24} /></div>
            <div>
              <span className="eyebrow">Hospital</span>
              <h1>{query.data.hospital.name}</h1>
              {query.data.hospital.location && <p className="meta"><MapPin size={16} />{query.data.hospital.location}</p>}
              {query.data.hospital.phone && <a className="meta" href={`tel:${query.data.hospital.phone}`}><Phone size={16} />{query.data.hospital.phone}</a>}
              {query.data.hospital.location && (
                <a
                  className="text-link"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.data.hospital.location)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Maps
                </a>
              )}
            </div>
          </section>
          <section className="capacity-card">
            <div className="section-heading"><h2>Bed capacity</h2><button className="secondary-button" type="button" onClick={() => query.refetch()}>Refresh</button></div>
            <div className="capacity-grid">
              <div><span>Total</span><strong>{query.data.occupancy?.totalBeds ?? '—'}</strong></div>
              <div><span>Available</span><strong>{query.data.occupancy?.availableBeds ?? '—'}</strong></div>
              <div><span>Occupied</span><strong>{query.data.occupancy?.occupiedBeds ?? '—'}</strong></div>
            </div>
            {query.data.bedTypes?.length > 0 ? (
              <div className="detail-bed-types">
                {query.data.bedTypes.map(bedType => (
                  <div className="detail-bed-type" key={bedType.type}>
                    <div><strong>{bedType.type}</strong><span>{bedType.available} available</span></div>
                    <div className="bed-type-progress" aria-label={`${bedType.available} available out of ${bedType.total} ${bedType.type} beds`}>
                      <span style={{ width: `${bedType.total ? (bedType.available / bedType.total) * 100 : 0}%` }} />
                    </div>
                    <span>{bedType.available}/{bedType.total}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="availability-gap">No bed records reported.</p>
            )}
            <p className="last-updated">Checked at {query.data.checkedAt ? new Date(query.data.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'recently'}</p>
          </section>
        </>
      )}
    </main>
  )
}
