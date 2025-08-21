import { useState, useEffect } from 'react'
import { useParams, useLocation, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useGuestAuth } from '../hooks/useGuestAuth'

function WeddingDetails() {
  const { weddingId } = useParams()
  const location = useLocation()
  const { guest, loading: authLoading, logout } = useGuestAuth(weddingId)
  const [wedding, setWedding] = useState(location.state?.wedding || null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(!wedding)

  useEffect(() => {
    fetchWeddingData()
  }, [weddingId])

  const fetchWeddingData = async () => {
    try {
      if (!wedding) {
        const { data: weddingData } = await supabase
          .from('weddings')
          .select('*')
          .eq('id', weddingId)
          .single()
        setWedding(weddingData)
      }

      const { data: eventsData } = await supabase
        .from('events')
        .select('*')
        .eq('wedding_id', weddingId)
        .eq('is_active', true)
        .order('event_date', { ascending: true })

      setEvents(eventsData || [])
    } catch (error) {
      console.error('Error fetching wedding data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return <div className="loading">Authenticating...</div>
  }

  if (loading) {
    return <div className="loading">Loading wedding details...</div>
  }

  if (!wedding) {
    return <div className="error">Wedding not found</div>
  }

  return (
    <div className="wedding-details">
      <header className="wedding-header">
        <h1>{wedding.bride_name} & {wedding.groom_name}</h1>
        <p className="wedding-date">{new Date(wedding.wedding_date).toLocaleDateString()}</p>
        <p className="wedding-venue">{wedding.venue_name}</p>
        {wedding.description && <p className="wedding-description">{wedding.description}</p>}
      </header>

      <div className="wedding-actions">
        <Link to={`/wedding/${weddingId}/rsvp`} className="action-button">
          📅 RSVP to Events
        </Link>
        <Link to={`/wedding/${weddingId}/requests`} className="action-button">
          🍽️ Submit Requests
        </Link>
        <Link to={`/wedding/${weddingId}/photos`} className="action-button">
          📸 Upload Photos
        </Link>
      </div>

      {events.length > 0 && (
        <div className="events-list">
          <h2>Wedding Events</h2>
          {events.map(event => (
            <div key={event.id} className="event-card">
              <h3>{event.name}</h3>
              <p className="event-date">{new Date(event.event_date).toLocaleString()}</p>
              {event.venue_name && <p className="event-venue">{event.venue_name}</p>}
              {event.description && <p className="event-description">{event.description}</p>}
              {event.dress_code && <p className="dress-code">Dress Code: {event.dress_code}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default WeddingDetails