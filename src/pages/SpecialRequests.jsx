import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useGuestAuth } from '../hooks/useGuestAuth'

function SpecialRequests() {
  const { weddingId } = useParams()
  const navigate = useNavigate()
  const { guest, loading: authLoading, logout } = useGuestAuth(weddingId)
  const [events, setEvents] = useState([])
  const [requests, setRequests] = useState([])
  const [newRequest, setNewRequest] = useState({
    type: 'meal_preference',
    eventId: '',
    title: '',
    description: '',
    priority: 'medium'
  })
  const [guestInfo, setGuestInfo] = useState({
    firstName: '',
    lastName: '',
    email: ''
  })
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const requestTypes = [
    { value: 'meal_preference', label: 'Meal Preference' },
    { value: 'seating_preference', label: 'Seating Preference' },
    { value: 'song_request', label: 'Song Request' },
    { value: 'accessibility', label: 'Accessibility Need' },
    { value: 'other', label: 'Other Request' }
  ]

  const priorities = [
    { value: 'low', label: 'Low Priority' },
    { value: 'medium', label: 'Medium Priority' },
    { value: 'high', label: 'High Priority' }
  ]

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
    } catch (error) {
      console.error('Error fetching events:', error)
    }
  }

  const fetchGuestRequests = async (guestId) => {
    try {
      const { data } = await supabase
        .from('special_requests')
        .select(`
          *,
          events(name)
        `)
        .eq('guest_id', guestId)
        .order('created_at', { ascending: false })

      setRequests(data || [])
    } catch (error) {
      console.error('Error fetching requests:', error)
    }
  }

  const handleGuestInfoSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const { data: existingGuest, error: fetchError } = await supabase
        .from('guests')
        .select('*')
        .eq('wedding_id', weddingId)
        .eq('email', guestInfo.email)
        .single()

      if (existingGuest) {
        setGuest(existingGuest)
        await fetchGuestRequests(existingGuest.id)
      } else {
        const { data: newGuest, error: createError } = await supabase
          .from('guests')
          .insert({
            wedding_id: weddingId,
            email: guestInfo.email,
            first_name: guestInfo.firstName,
            last_name: guestInfo.lastName
          })
          .select()
          .single()

        if (createError) throw createError
        setGuest(newGuest)
      }
    } catch (error) {
      console.error('Error with guest info:', error)
      alert('Error processing guest information. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleRequestSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const { error } = await supabase
        .from('special_requests')
        .insert({
          guest_id: guest.id,
          event_id: newRequest.eventId || null,
          request_type: newRequest.type,
          title: newRequest.title,
          description: newRequest.description,
          priority: newRequest.priority
        })

      if (error) throw error

      alert('Request submitted successfully!')
      setNewRequest({
        type: 'meal_preference',
        eventId: '',
        title: '',
        description: '',
        priority: 'medium'
      })
      
      await fetchGuestRequests(guest.id)
    } catch (error) {
      console.error('Error submitting request:', error)
      alert('Error submitting request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#dc3545'
      case 'medium': return '#ffc107'
      case 'low': return '#28a745'
      default: return '#6c757d'
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'fulfilled': return '#28a745'
      case 'acknowledged': return '#ffc107'
      case 'pending': return '#6c757d'
      default: return '#6c757d'
    }
  }

  if (!guest) {
    return (
      <div className="requests-container">
        <h1>Submit Special Requests</h1>
        <div className="guest-identification">
          <h2>Please identify yourself to submit requests</h2>
          <form onSubmit={handleGuestInfoSubmit} className="guest-form">
            <div className="form-row">
              <input
                type="text"
                placeholder="First Name"
                value={guestInfo.firstName}
                onChange={(e) => setGuestInfo(prev => ({ ...prev, firstName: e.target.value }))}
                required
              />
              <input
                type="text"
                placeholder="Last Name"
                value={guestInfo.lastName}
                onChange={(e) => setGuestInfo(prev => ({ ...prev, lastName: e.target.value }))}
                required
              />
            </div>
            <input
              type="email"
              placeholder="Email Address"
              value={guestInfo.email}
              onChange={(e) => setGuestInfo(prev => ({ ...prev, email: e.target.value }))}
              required
            />
            <button type="submit" disabled={loading} className="submit-button">
              {loading ? 'Processing...' : 'Continue'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="requests-container">
      <div className="requests-header">
        <h1>Special Requests</h1>
        <p>Welcome, {guest.first_name}! Submit your preferences and special requests below.</p>
        <button 
          onClick={() => navigate(`/wedding/${weddingId}`)}
          className="back-button"
        >
          ← Back to Wedding Details
        </button>
      </div>

      <div className="requests-content">
        <div className="new-request-form">
          <h2>Submit New Request</h2>
          <form onSubmit={handleRequestSubmit}>
            <div className="form-group">
              <label>Request Type</label>
              <select
                value={newRequest.type}
                onChange={(e) => setNewRequest(prev => ({ ...prev, type: e.target.value }))}
                required
              >
                {requestTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Related Event (Optional)</label>
              <select
                value={newRequest.eventId}
                onChange={(e) => setNewRequest(prev => ({ ...prev, eventId: e.target.value }))}
              >
                <option value="">All Events</option>
                {events.map(event => (
                  <option key={event.id} value={event.id}>
                    {event.name} - {new Date(event.event_date).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Request Title</label>
              <input
                type="text"
                placeholder="Brief summary of your request"
                value={newRequest.title}
                onChange={(e) => setNewRequest(prev => ({ ...prev, title: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                placeholder="Please provide details about your request..."
                value={newRequest.description}
                onChange={(e) => setNewRequest(prev => ({ ...prev, description: e.target.value }))}
                required
                rows="4"
              />
            </div>

            <div className="form-group">
              <label>Priority Level</label>
              <select
                value={newRequest.priority}
                onChange={(e) => setNewRequest(prev => ({ ...prev, priority: e.target.value }))}
              >
                {priorities.map(priority => (
                  <option key={priority.value} value={priority.value}>{priority.label}</option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={submitting} className="submit-button">
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </div>

        {requests.length > 0 && (
          <div className="existing-requests">
            <h2>Your Previous Requests</h2>
            <div className="requests-list">
              {requests.map(request => (
                <div key={request.id} className="request-card">
                  <div className="request-header">
                    <h3>{request.title}</h3>
                    <div className="request-meta">
                      <span 
                        className="priority-badge"
                        style={{ backgroundColor: getPriorityColor(request.priority) }}
                      >
                        {request.priority.toUpperCase()}
                      </span>
                      <span 
                        className="status-badge"
                        style={{ backgroundColor: getStatusColor(request.status) }}
                      >
                        {request.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p className="request-type">{requestTypes.find(t => t.value === request.request_type)?.label}</p>
                  {request.events && <p className="request-event">For: {request.events.name}</p>}
                  <p className="request-description">{request.description}</p>
                  <p className="request-date">
                    Submitted: {new Date(request.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SpecialRequests