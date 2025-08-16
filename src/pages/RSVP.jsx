import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function RSVP() {
  const { weddingId } = useParams()
  const [events, setEvents] = useState([])
  const [guestInfo, setGuestInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    plusOneName: ''
  })
  const [responses, setResponses] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchEvents()
  }, [weddingId])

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

  const handleGuestInfoChange = (field, value) => {
    setGuestInfo(prev => ({ ...prev, [field]: value }))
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
      // First, create or update guest record
      const { data: guest, error: guestError } = await supabase
        .from('guests')
        .upsert({
          wedding_id: weddingId,
          email: guestInfo.email,
          first_name: guestInfo.firstName,
          last_name: guestInfo.lastName,
          phone_number: guestInfo.phoneNumber,
          plus_one_name: guestInfo.plusOneName
        }, {
          onConflict: 'wedding_id,email'
        })
        .select()
        .single()

      if (guestError) throw guestError

      // Then, submit RSVP responses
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

  if (loading) {
    return <div className="loading">Loading events...</div>
  }

  return (
    <div className="rsvp-container">
      <h1>RSVP for Wedding Events</h1>
      
      <form onSubmit={handleSubmit} className="rsvp-form">
        <div className="guest-info">
          <h2>Your Information</h2>
          <div className="form-row">
            <input
              type="text"
              placeholder="First Name"
              value={guestInfo.firstName}
              onChange={(e) => handleGuestInfoChange('firstName', e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Last Name"
              value={guestInfo.lastName}
              onChange={(e) => handleGuestInfoChange('lastName', e.target.value)}
              required
            />
          </div>
          <input
            type="email"
            placeholder="Email Address"
            value={guestInfo.email}
            onChange={(e) => handleGuestInfoChange('email', e.target.value)}
            required
          />
          <input
            type="tel"
            placeholder="Phone Number (optional)"
            value={guestInfo.phoneNumber}
            onChange={(e) => handleGuestInfoChange('phoneNumber', e.target.value)}
          />
          <input
            type="text"
            placeholder="Plus One Name (optional)"
            value={guestInfo.plusOneName}
            onChange={(e) => handleGuestInfoChange('plusOneName', e.target.value)}
          />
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