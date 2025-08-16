import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function AdminDashboard() {
  const { weddingId } = useParams()
  const navigate = useNavigate()
  const [wedding, setWedding] = useState(null)
  const [events, setEvents] = useState([])
  const [guests, setGuests] = useState([])
  const [rsvps, setRsvps] = useState([])
  const [requests, setRequests] = useState([])
  const [photos, setPhotos] = useState([])
  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [adminPassword, setAdminPassword] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Simple admin password for demo (in production, use proper authentication)
  const ADMIN_PASSWORD = 'admin123'

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllData()
    }
  }, [weddingId, isAuthenticated])

  const handleAdminLogin = (e) => {
    e.preventDefault()
    if (adminPassword === ADMIN_PASSWORD) {
      setIsAuthenticated(true)
      setAdminPassword('')
    } else {
      alert('Incorrect admin password')
    }
  }

  const fetchAllData = async () => {
    setLoading(true)
    try {
      await Promise.all([
        fetchWedding(),
        fetchEvents(),
        fetchGuests(),
        fetchRSVPs(),
        fetchRequests(),
        fetchPhotos()
      ])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchWedding = async () => {
    const { data } = await supabase
      .from('weddings')
      .select('*')
      .eq('id', weddingId)
      .single()
    setWedding(data)
  }

  const fetchEvents = async () => {
    const { data } = await supabase
      .from('events')
      .select('*')
      .eq('wedding_id', weddingId)
      .order('event_date', { ascending: true })
    setEvents(data || [])
  }

  const fetchGuests = async () => {
    const { data } = await supabase
      .from('guests')
      .select('*')
      .eq('wedding_id', weddingId)
      .order('created_at', { ascending: false })
    setGuests(data || [])
  }

  const fetchRSVPs = async () => {
    const { data } = await supabase
      .from('rsvp_responses')
      .select(`
        *,
        guests(first_name, last_name, email),
        events(name, event_date)
      `)
      .eq('guest_id', supabase.from('guests').select('id').eq('wedding_id', weddingId))
      .order('responded_at', { ascending: false })
    setRsvps(data || [])
  }

  const fetchRequests = async () => {
    const { data } = await supabase
      .from('special_requests')
      .select(`
        *,
        guests(first_name, last_name, email),
        events(name)
      `)
      .eq('guest_id', supabase.from('guests').select('id').eq('wedding_id', weddingId))
      .order('created_at', { ascending: false })
    setRequests(data || [])
  }

  const fetchPhotos = async () => {
    const { data } = await supabase
      .from('photos')
      .select(`
        *,
        guests(first_name, last_name, email),
        events(name)
      `)
      .eq('wedding_id', weddingId)
      .order('uploaded_at', { ascending: false })
    setPhotos(data || [])
  }

  const updateRequestStatus = async (requestId, newStatus) => {
    try {
      const { error } = await supabase
        .from('special_requests')
        .update({ status: newStatus })
        .eq('id', requestId)

      if (error) throw error
      await fetchRequests()
    } catch (error) {
      console.error('Error updating request:', error)
      alert('Error updating request status')
    }
  }

  const approvePhoto = async (photoId, approved) => {
    try {
      const { error } = await supabase
        .from('photos')
        .update({ 
          is_approved: approved,
          approved_at: approved ? new Date().toISOString() : null
        })
        .eq('id', photoId)

      if (error) throw error
      await fetchPhotos()
    } catch (error) {
      console.error('Error updating photo:', error)
      alert('Error updating photo approval')
    }
  }

  const getStats = () => {
    const totalGuests = guests.length
    const respondedGuests = new Set(rsvps.map(r => r.guest_id)).size
    const pendingRequests = requests.filter(r => r.status === 'pending').length
    const pendingPhotos = photos.filter(p => !p.is_approved).length
    
    return { totalGuests, respondedGuests, pendingRequests, pendingPhotos }
  }

  if (!isAuthenticated) {
    return (
      <div className="admin-container">
        <div className="admin-login">
          <h1>Admin Dashboard</h1>
          <p>Please enter the admin password to access the dashboard</p>
          <form onSubmit={handleAdminLogin} className="admin-login-form">
            <input
              type="password"
              placeholder="Admin Password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              required
            />
            <button type="submit" className="submit-button">
              Login
            </button>
          </form>
          <div className="demo-info">
            <p><small>Demo password: admin123</small></p>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return <div className="loading">Loading dashboard data...</div>
  }

  const stats = getStats()

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>{wedding?.title} - {wedding?.bride_name} & {wedding?.groom_name}</p>
        <div className="header-actions">
          <button 
            onClick={() => navigate(`/wedding/${weddingId}`)}
            className="back-button"
          >
            ← View Public Wedding Page
          </button>
          <button 
            onClick={() => setIsAuthenticated(false)}
            className="logout-button"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="admin-tabs">
        <button 
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={activeTab === 'guests' ? 'active' : ''}
          onClick={() => setActiveTab('guests')}
        >
          Guests ({stats.totalGuests})
        </button>
        <button 
          className={activeTab === 'rsvps' ? 'active' : ''}
          onClick={() => setActiveTab('rsvps')}
        >
          RSVPs
        </button>
        <button 
          className={activeTab === 'requests' ? 'active' : ''}
          onClick={() => setActiveTab('requests')}
        >
          Requests ({stats.pendingRequests})
        </button>
        <button 
          className={activeTab === 'photos' ? 'active' : ''}
          onClick={() => setActiveTab('photos')}
        >
          Photos ({stats.pendingPhotos})
        </button>
      </div>

      <div className="admin-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="stats-grid">
              <div className="stat-card">
                <h3>{stats.totalGuests}</h3>
                <p>Total Guests</p>
              </div>
              <div className="stat-card">
                <h3>{stats.respondedGuests}</h3>
                <p>RSVP Responses</p>
              </div>
              <div className="stat-card">
                <h3>{stats.pendingRequests}</h3>
                <p>Pending Requests</p>
              </div>
              <div className="stat-card">
                <h3>{stats.pendingPhotos}</h3>
                <p>Photos to Review</p>
              </div>
            </div>

            <div className="recent-activity">
              <h2>Recent Activity</h2>
              <div className="activity-list">
                {requests.slice(0, 5).map(request => (
                  <div key={`request-${request.id}`} className="activity-item">
                    <span className="activity-type">Request</span>
                    <span>{request.guests?.first_name} {request.guests?.last_name} submitted: {request.title}</span>
                    <span className="activity-time">{new Date(request.created_at).toLocaleDateString()}</span>
                  </div>
                ))}
                {photos.slice(0, 3).map(photo => (
                  <div key={`photo-${photo.id}`} className="activity-item">
                    <span className="activity-type">Photo</span>
                    <span>{photo.guests?.first_name} {photo.guests?.last_name} uploaded a photo</span>
                    <span className="activity-time">{new Date(photo.uploaded_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'guests' && (
          <div className="guests-tab">
            <h2>Guest List</h2>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Plus One</th>
                    <th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {guests.map(guest => (
                    <tr key={guest.id}>
                      <td>{guest.first_name} {guest.last_name}</td>
                      <td>{guest.email}</td>
                      <td>{guest.phone_number || 'Not provided'}</td>
                      <td>{guest.plus_one_name || 'None'}</td>
                      <td>{new Date(guest.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'rsvps' && (
          <div className="rsvps-tab">
            <h2>RSVP Responses</h2>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Event</th>
                    <th>Status</th>
                    <th>Guest Count</th>
                    <th>Notes</th>
                    <th>Response Date</th>
                  </tr>
                </thead>
                <tbody>
                  {rsvps.map(rsvp => (
                    <tr key={rsvp.id}>
                      <td>{rsvp.guests?.first_name} {rsvp.guests?.last_name}</td>
                      <td>{rsvp.events?.name}</td>
                      <td>
                        <span className={`status-badge ${rsvp.status}`}>
                          {rsvp.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>{rsvp.guest_count}</td>
                      <td>{rsvp.notes || 'None'}</td>
                      <td>{new Date(rsvp.responded_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="requests-tab">
            <h2>Special Requests</h2>
            <div className="requests-list">
              {requests.map(request => (
                <div key={request.id} className="request-item">
                  <div className="request-header">
                    <h3>{request.title}</h3>
                    <div className="request-actions">
                      <select
                        value={request.status}
                        onChange={(e) => updateRequestStatus(request.id, e.target.value)}
                        className="status-select"
                      >
                        <option value="pending">Pending</option>
                        <option value="acknowledged">Acknowledged</option>
                        <option value="fulfilled">Fulfilled</option>
                      </select>
                    </div>
                  </div>
                  <p><strong>From:</strong> {request.guests?.first_name} {request.guests?.last_name}</p>
                  <p><strong>Type:</strong> {request.request_type.replace('_', ' ')}</p>
                  {request.events && <p><strong>Event:</strong> {request.events.name}</p>}
                  <p><strong>Priority:</strong> {request.priority}</p>
                  <p><strong>Description:</strong> {request.description}</p>
                  <p><strong>Submitted:</strong> {new Date(request.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'photos' && (
          <div className="photos-tab">
            <h2>Photo Gallery</h2>
            <div className="admin-photos-grid">
              {photos.map(photo => (
                <div key={photo.id} className="admin-photo-card">
                  <img 
                    src={`${supabase.storage.from('wedding-photos').getPublicUrl(photo.file_path).data.publicUrl}`}
                    alt={photo.original_filename}
                    className="admin-photo-thumbnail"
                  />
                  <div className="admin-photo-info">
                    <p><strong>By:</strong> {photo.guests?.first_name} {photo.guests?.last_name}</p>
                    {photo.events && <p><strong>Event:</strong> {photo.events.name}</p>}
                    {photo.caption && <p><strong>Caption:</strong> {photo.caption}</p>}
                    <p><strong>Status:</strong> {photo.is_approved ? 'Approved' : 'Pending'}</p>
                    <div className="photo-actions">
                      {!photo.is_approved && (
                        <button 
                          onClick={() => approvePhoto(photo.id, true)}
                          className="approve-button"
                        >
                          Approve
                        </button>
                      )}
                      {photo.is_approved && (
                        <button 
                          onClick={() => approvePhoto(photo.id, false)}
                          className="reject-button"
                        >
                          Unapprove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboard