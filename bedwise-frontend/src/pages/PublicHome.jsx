import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Building2, MapPin, Phone, Search } from 'lucide-react'
import { getPublicHospitals } from '../api/publicAvailability'
import { EmptyState, ErrorState, Skeleton } from '../components/States'

function formatCheckedAt(isoTimestamp) {
  if (!isoTimestamp) return 'recently'
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return 'recently'
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function PublicHome() {
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useState(params.get('q') || '')
  const [cityDraft, setCityDraft] = useState(params.get('city') || '')
  const query = useQuery({
    queryKey: ['public', 'hospitals'],
    queryFn: getPublicHospitals,
    refetchInterval: 30_000,
  })

  const filtered = useMemo(() => {
    const search = (params.get('q') || '').trim().toLowerCase()
    const city = (params.get('city') || '').trim().toLowerCase()
    return (query.data || []).filter(hospital => {
      const location = `${hospital.location || ''}`.toLowerCase()
      return (!search || `${hospital.name || ''} ${location}`.toLowerCase().includes(search))
        && (!city || location.includes(city))
    })
  }, [query.data, params])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params)
      if (draft.trim()) next.set('q', draft.trim())
      else next.delete('q')
      if (cityDraft.trim()) next.set('city', cityDraft.trim())
      else next.delete('city')
      if (next.toString() !== params.toString()) setParams(next, { replace: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [draft, cityDraft, params, setParams])

  function submit(event) {
    event.preventDefault()
    const next = new URLSearchParams(params)
    if (draft.trim()) next.set('q', draft.trim())
    else next.delete('q')
    if (cityDraft.trim()) next.set('city', cityDraft.trim())
    else next.delete('city')
    setParams(next)
  }

  return (
    <main>
      <section className="public-hero">
        <div>
          <span className="eyebrow">Hospital bed availability</span>
          <h1>Find an available bed near you</h1>
          <p>Search participating hospitals and check their live bed capacity.</p>
        </div>
        <form className="public-search" role="search" onSubmit={submit}>
          <label>
            <span>Hospital name or location</span>
            <div className="search-input">
              <Search size={18} />
              <input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Try a hospital or city" />
            </div>
          </label>
          <label>
            <span>City</span>
            <div className="search-input">
              <input value={cityDraft} onChange={event => setCityDraft(event.target.value)} placeholder="City" />
            </div>
          </label>
          <button className="primary-button" type="submit">Search</button>
        </form>
      </section>

      <section className="directory-section" aria-labelledby="hospital-directory-title">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Nearby care</span>
            <h2 id="hospital-directory-title">Hospitals</h2>
          </div>
          <button className="secondary-button" type="button" onClick={() => query.refetch()}>Refresh</button>
        </div>

        {query.isLoading && <Skeleton />}
        {query.isError && (
          query.error.code === 'PUBLIC_API_NOT_AVAILABLE'
            ? <EmptyState title="Live public availability is not connected" message="The backend currently protects hospital and bed endpoints. Public read-only endpoints are required before live availability can appear." />
            : <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
        )}
        {!query.isLoading && !query.isError && filtered.length === 0 && (
          <EmptyState title="No hospitals found" message="Try a different hospital name or location." action="Clear search" onAction={() => { setDraft(''); setCityDraft(''); setParams({}) }} />
        )}
        {!query.isLoading && filtered.length > 0 && (
          <div className="hospital-grid">
            {filtered.map(hospital => (
              <article className="hospital-card" key={hospital.id}>
                <div className="hospital-card-icon"><Building2 size={20} /></div>
                <div>
                  <h3>{hospital.name}</h3>
                  {hospital.location && <p className="meta"><MapPin size={14} />{hospital.location}</p>}
                  {hospital.phone && <a className="meta" href={`tel:${hospital.phone}`}><Phone size={14} />{hospital.phone}</a>}
                  <div className="public-capacity">
                    <div className="public-capacity-total">
                      <strong>{hospital.availableBeds}</strong>
                      <span>available / {hospital.totalBeds} beds</span>
                    </div>
                    {hospital.bedTypes?.length > 0 ? (
                      <div className="bed-type-chips" aria-label={`Bed availability at ${hospital.name}`}>
                        {hospital.bedTypes.map(bedType => (
                          <span className="bed-type-chip" key={bedType.type}>
                            {bedType.type}: {bedType.available}/{bedType.total}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="availability-gap">No bed records reported.</p>
                    )}
                  </div>
                  <p className="last-updated">Checked {formatCheckedAt(hospital.checkedAt)}</p>
                  <Link className="text-link" to={`/hospitals/${hospital.id}`}>View hospital</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
