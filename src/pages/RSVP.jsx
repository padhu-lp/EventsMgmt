import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useGuestAuth } from '../hooks/useGuestAuth'

function RSVP() {
  const { weddingId } = useParams()
  const navigate = useNavigate()
  const { guest, loading: authLoading, logout } = useGuestAuth(weddingId)
  const [events, setEvents] = useState([])
  const [responses, setResponses] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (guest) {
      fetchEvents()
      fetchExistingResponses()
    }
  }, [guest])

  const fetchEvents = async () => {
    try {
      const { data } = await supabase
        .from('events')
        .select('*')
        .eq('wedding_id', weddingId)
        .eq('is_active', true)
        .order('event_date', { ascending: true })

      setEvents(data || [])
      
      const initialResponses = {}
      data?.forEach(event => {
        initialResponses[event.id] = {
          status: 'not_attending',
          guestCount: 1,
          notes: ''
        }
      })
      setResponses(initialResponses)
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchExistingResponses = async () => {
    try {
      const { data } = await supabase
        .from('rsvp_responses')
        .select('*')
        .eq('guest_id', guest.id)

      if (data && data.length > 0) {
        const existingResponses = {}
        data.forEach(response => {
          existingResponses[response.event_id] = {
            status: response.status,
            guestCount: response.guest_count,
            notes: response.notes || ''
          }
        })
        setResponses(prev => ({ ...prev, ...existingResponses }))
      }
    } catch (error) {
      console.error('Error fetching existing responses:', error)
    }
  }


  const handleResponseChange = (eventId, field, value) => {
    setResponses(prev => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        [field]: value
      }
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      // Submit RSVP responses for the authenticated guest
      const rsvpData = Object.entries(responses).map(([eventId, response]) => ({
        guest_id: guest.id,
        event_id: eventId,
        status: response.status,
        guest_count: response.status === 'attending' ? response.guestCount : 0,
        notes: response.notes
      }))

      const { error: rsvpError } = await supabase
        .from('rsvp_responses')
        .upsert(rsvpData, {
          onConflict: 'guest_id,event_id'
        })

      if (rsvpError) throw rsvpError

      alert('RSVP submitted successfully!')
    } catch (error) {
      console.error('Error submitting RSVP:', error)
      alert('Error submitting RSVP. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading) {
    return <div className="loading">Authenticating...</div>
  }

  if (!guest) {
    return <div className="loading">Redirecting to login...</div>
  }

  if (loading) {
    return <div className="loading">Loading events...</div>
  }

  return (
    <div className="rsvp-container">
      <div className="rsvp-header">
        <h1>RSVP for Wedding Events</h1>
        <p>Welcome, {guest.first_name} {guest.last_name}!</p>
        <div className="header-actions">
          <button 
            type="button"
            onClick={() => navigate(`/wedding/${weddingId}`)}
            className="back-button"
          >
            ← Back to Wedding Details
          </button>
          <button 
            type="button"
            onClick={logout}
            className="logout-button"
          >
            Logout
          </button>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="rsvp-form">
        <div className="guest-info">
          <h2>Your RSVP Status</h2>
          <p>Please respond for each event below. You can update your responses anytime.</p>
        </div>

        <div className="events-rsvp">
          <h2>Event RSVPs</h2>
          {events.map(event => (
            <div key={event.id} className="event-rsvp">
              <h3>{event.name}</h3>
              <p>{new Date(event.event_date).toLocaleString()}</p>
              
              <div className="rsvp-options">
                <label>
                  <input
                    type="radio"
                    name={`status-${event.id}`}
                    value="attending"
                    checked={responses[event.id]?.status === 'attending'}
                    onChange={(e) => handleResponseChange(event.id, 'status', e.target.value)}
                  />
                  Attending
                </label>
                <label>
                  <input
                    type="radio"
                    name={`status-${event.id}`}
                    value="not_attending"
                    checked={responses[event.id]?.status === 'not_attending'}
                    onChange={(e) => handleResponseChange(event.id, 'status', e.target.value)}
                  />
                  Not Attending
                </label>
                <label>
                  <input
                    type="radio"
                    name={`status-${event.id}`}
                    value="maybe"
                    checked={responses[event.id]?.status === 'maybe'}
                    onChange={(e) => handleResponseChange(event.id, 'status', e.target.value)}
                  />
                  Maybe
                </label>
              </div>

              {responses[event.id]?.status === 'attending' && (
                <div className="guest-count">
                  <label>
                    Number of Guests:
                    <input
                      type="number"
                      min="1"
                      max={event.max_guests || 10}
                      value={responses[event.id]?.guestCount || 1}
                      onChange={(e) => handleResponseChange(event.id, 'guestCount', parseInt(e.target.value))}
                    />
                  </label>
                </div>
              )}

              <textarea
                placeholder="Any notes or special requests for this event?"
                value={responses[event.id]?.notes || ''}
                onChange={(e) => handleResponseChange(event.id, 'notes', e.target.value)}
              />
            </div>
          ))}
        </div>

        <button type="submit" disabled={submitting} className="submit-button">
          {submitting ? 'Submitting...' : 'Submit RSVP'}
        </button>
      </form>
    </div>
  )
}

export default RSVP