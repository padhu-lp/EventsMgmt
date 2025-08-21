import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function WeddingSetup() {
  const navigate = useNavigate()
  const [admin, setAdmin] = useState(null)
  const [wedding, setWedding] = useState(null)
  const [weddingData, setWeddingData] = useState({
    title: '',
    brideName: '',
    groomName: '',
    weddingDate: '',
    venueName: '',
    venueAddress: '',
    description: '',
    invitationCode: '',
    invitationHeading: ''
  })
  const [events, setEvents] = useState([
    { name: '', description: '', eventDate: '', eventTime: '', venueName: '', venueAddress: '', dressCode: '', maxGuests: '' }
  ])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    checkAdminAuth()
  }, [])

  const checkAdminAuth = () => {
    const adminSession = localStorage.getItem('adminSession')
    if (!adminSession) {
      navigate('/admin/login')
      return
    }

    const adminData = JSON.parse(adminSession)
    setAdmin(adminData)
    fetchExistingData(adminData.id)
  }

  const fetchExistingData = async (adminId) => {
    try {
      // Check if admin has existing wedding setup
      const { data: existingWedding } = await supabase
        .from('weddings')
        .select('*')
        .eq('admin_id', adminId)
        .single()

      if (existingWedding) {
        setWedding(existingWedding)
        setWeddingData({
          title: existingWedding.title || '',
          brideName: existingWedding.bride_name || '',
          groomName: existingWedding.groom_name || '',
          weddingDate: existingWedding.wedding_date ? existingWedding.wedding_date.split('T')[0] : '',
          venueName: existingWedding.venue_name || '',
          venueAddress: existingWedding.venue_address || '',
          description: existingWedding.description || '',
          invitationCode: existingWedding.invitation_code || '',
          invitationHeading: existingWedding.invitation_heading || ''
        })

        // Fetch existing events
        const { data: existingEvents } = await supabase
          .from('events')
          .select('*')
          .eq('wedding_id', existingWedding.id)
          .order('event_date', { ascending: true })

        if (existingEvents && existingEvents.length > 0) {
          const formattedEvents = existingEvents.map(event => ({
            id: event.id,
            name: event.name || '',
            description: event.description || '',
            eventDate: event.event_date ? event.event_date.split('T')[0] : '',
            eventTime: event.event_date ? event.event_date.split('T')[1]?.substring(0, 5) : '',
            venueName: event.venue_name || '',
            venueAddress: event.venue_address || '',
            dressCode: event.dress_code || '',
            maxGuests: event.max_guests || ''
          }))
          setEvents(formattedEvents)
        }
      }
    } catch (error) {
      console.error('Error fetching existing data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleWeddingDataChange = (field, value) => {
    setWeddingData(prev => ({ ...prev, [field]: value }))
  }

  const handleEventChange = (index, field, value) => {
    const updatedEvents = [...events]
    updatedEvents[index][field] = value
    setEvents(updatedEvents)
  }

  const addEvent = () => {
    if (events.length < 6) {
      setEvents([...events, {
        name: '', description: '', eventDate: '', eventTime: '', 
        venueName: '', venueAddress: '', dressCode: '', maxGuests: ''
      }])
    }
  }

  const removeEvent = (index) => {
    if (events.length > 1) {
      setEvents(events.filter((_, i) => i !== index))
    }
  }

  const generateInvitationCode = () => {
    const code = (weddingData.brideName.substring(0, 4) + weddingData.groomName.substring(0, 4) + 
                 new Date().getFullYear()).toUpperCase().replace(/[^A-Z0-9]/g, '')
    setWeddingData(prev => ({ ...prev, invitationCode: code }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      let weddingId = wedding?.id

      // Create or update wedding
      const weddingRecord = {
        admin_id: admin.id,
        title: weddingData.title,
        bride_name: weddingData.brideName,
        groom_name: weddingData.groomName,
        wedding_date: weddingData.weddingDate,
        venue_name: weddingData.venueName,
        venue_address: weddingData.venueAddress,
        description: weddingData.description,
        invitation_code: weddingData.invitationCode,
        invitation_heading: weddingData.invitationHeading,
        is_setup_complete: true,
        is_active: true
      }

      if (wedding) {
        // Update existing wedding
        const { error } = await supabase
          .from('weddings')
          .update(weddingRecord)
          .eq('id', wedding.id)

        if (error) throw error
      } else {
        // Create new wedding
        const { data: newWedding, error } = await supabase
          .from('weddings')
          .insert(weddingRecord)
          .select()
          .single()

        if (error) throw error
        weddingId = newWedding.id
        setWedding(newWedding)
      }

      // Delete existing events and create new ones
      if (wedding) {
        await supabase
          .from('events')
          .delete()
          .eq('wedding_id', weddingId)
      }

      // Insert new events
      const eventRecords = events
        .filter(event => event.name.trim() !== '')
        .map(event => ({
          wedding_id: weddingId,
          name: event.name,
          description: event.description,
          event_date: `${event.eventDate}T${event.eventTime || '12:00'}:00`,
          venue_name: event.venueName,
          venue_address: event.venueAddress,
          dress_code: event.dressCode,
          max_guests: event.maxGuests ? parseInt(event.maxGuests) : null,
          is_active: true
        }))

      if (eventRecords.length > 0) {
        const { error: eventsError } = await supabase
          .from('events')
          .insert(eventRecords)

        if (eventsError) throw eventsError
      }

      alert('Wedding setup saved successfully!')
      navigate('/admin/dashboard')
    } catch (error) {
      console.error('Error saving wedding setup:', error)
      alert('Error saving wedding setup. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="loading">Loading wedding setup...</div>
  }

  return (
    <div className="wedding-setup-container">
      <div className="setup-header">
        <h1>🎊 Wedding Setup</h1>
        <p>Configure your wedding details and events</p>
        <button onClick={() => navigate('/admin/dashboard')} className="back-button">
          ← Back to Dashboard
        </button>
      </div>

      <form onSubmit={handleSave} className="setup-form">
        <div className="setup-section">
          <h2>Wedding Information</h2>
          
          <div className="form-group">
            <label>Wedding Title</label>
            <input
              type="text"
              placeholder="e.g., A Beautiful Beginning"
              value={weddingData.title}
              onChange={(e) => handleWeddingDataChange('title', e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Bride's Name</label>
              <input
                type="text"
                placeholder="Bride's Name"
                value={weddingData.brideName}
                onChange={(e) => handleWeddingDataChange('brideName', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Groom's Name</label>
              <input
                type="text"
                placeholder="Groom's Name"
                value={weddingData.groomName}
                onChange={(e) => handleWeddingDataChange('groomName', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Wedding Date</label>
            <input
              type="date"
              value={weddingData.weddingDate}
              onChange={(e) => handleWeddingDataChange('weddingDate', e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Main Venue Name</label>
            <input
              type="text"
              placeholder="e.g., Grand Ballroom Hotel"
              value={weddingData.venueName}
              onChange={(e) => handleWeddingDataChange('venueName', e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Venue Address</label>
            <textarea
              placeholder="Full venue address"
              value={weddingData.venueAddress}
              onChange={(e) => handleWeddingDataChange('venueAddress', e.target.value)}
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Wedding Description</label>
            <textarea
              placeholder="Brief description of your wedding celebration"
              value={weddingData.description}
              onChange={(e) => handleWeddingDataChange('description', e.target.value)}
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Invitation Heading</label>
            <input
              type="text"
              placeholder="e.g., You're Invited to Our Wedding!"
              value={weddingData.invitationHeading}
              onChange={(e) => handleWeddingDataChange('invitationHeading', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Invitation Code</label>
            <div className="invitation-code-input">
              <input
                type="text"
                placeholder="Unique code for guests"
                value={weddingData.invitationCode}
                onChange={(e) => handleWeddingDataChange('invitationCode', e.target.value.toUpperCase())}
                required
              />
              <button type="button" onClick={generateInvitationCode} className="generate-button">
                Generate
              </button>
            </div>
          </div>
        </div>

        <div className="setup-section">
          <div className="events-header">
            <h2>Wedding Events (Max 6)</h2>
            <button type="button" onClick={addEvent} disabled={events.length >= 6} className="add-event-button">
              + Add Event
            </button>
          </div>

          {events.map((event, index) => (
            <div key={index} className="event-form">
              <div className="event-header">
                <h3>Event {index + 1}</h3>
                {events.length > 1 && (
                  <button type="button" onClick={() => removeEvent(index)} className="remove-event-button">
                    Remove
                  </button>
                )}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Event Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Wedding Ceremony"
                    value={event.name}
                    onChange={(e) => handleEventChange(index, 'name', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Max Guests</label>
                  <input
                    type="number"
                    placeholder="150"
                    value={event.maxGuests}
                    onChange={(e) => handleEventChange(index, 'maxGuests', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Event Date</label>
                  <input
                    type="date"
                    value={event.eventDate}
                    onChange={(e) => handleEventChange(index, 'eventDate', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Event Time</label>
                  <input
                    type="time"
                    value={event.eventTime}
                    onChange={(e) => handleEventChange(index, 'eventTime', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Venue Name</label>
                <input
                  type="text"
                  placeholder="e.g., Church of St. Mary"
                  value={event.venueName}
                  onChange={(e) => handleEventChange(index, 'venueName', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Venue Address</label>
                <input
                  type="text"
                  placeholder="Event venue address"
                  value={event.venueAddress}
                  onChange={(e) => handleEventChange(index, 'venueAddress', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Dress Code</label>
                <input
                  type="text"
                  placeholder="e.g., Formal Attire"
                  value={event.dressCode}
                  onChange={(e) => handleEventChange(index, 'dressCode', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Event Description</label>
                <textarea
                  placeholder="Brief description of this event"
                  value={event.description}
                  onChange={(e) => handleEventChange(index, 'description', e.target.value)}
                  rows="2"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="setup-actions">
          <button type="submit" disabled={saving} className="save-button">
            {saving ? 'Saving...' : 'Save Wedding Setup'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default WeddingSetup