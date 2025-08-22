import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function ManageResponses() {
  const { weddingId } = useParams()
  const navigate = useNavigate()
  const [admin, setAdmin] = useState(null)
  const [wedding, setWedding] = useState(null)
  const [activeTab, setActiveTab] = useState('rsvps')
  const [rsvps, setRsvps] = useState([])
  const [photos, setPhotos] = useState([])
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAdminAuth()
  }, [])

  useEffect(() => {
    if (admin && wedding) {
      fetchAllData()
    }
  }, [admin, wedding, activeTab])

  const checkAdminAuth = async () => {
    const adminSession = localStorage.getItem('adminSession')
    if (!adminSession) {
      navigate('/admin/login')
      return
    }

    const adminData = JSON.parse(adminSession)
    setAdmin(adminData)
    await fetchWedding(adminData.id)
  }

  const fetchWedding = async (adminId) => {
    try {
      const { data: weddingData } = await supabase
        .from('weddings')
        .select('*')
        .eq('admin_id', adminId)
        .eq('id', weddingId)
        .single()

      if (!weddingData) {
        alert('Wedding not found or access denied!')
        navigate('/admin/dashboard')
        return
      }

      setWedding(weddingData)
    } catch (error) {
      console.error('Error fetching wedding:', error)
      navigate('/admin/dashboard')
    }
  }

  const fetchAllData = async () => {
    setLoading(true)
    try {
      if (activeTab === 'rsvps') {
        await fetchRSVPs()
      } else if (activeTab === 'photos') {
        await fetchPhotos()
      } else if (activeTab === 'requests') {
        await fetchRequests()
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchRSVPs = async () => {
    const { data } = await supabase
      .from('rsvp_responses')
      .select(`
        *,
        guests(first_name, last_name, email),
        events(name, event_date)
      `)
      .eq('guests.wedding_id', weddingId)
      .order('created_at', { ascending: false })

    setRsvps(data || [])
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

    // Generate public URLs for photos
    if (data) {
      const photosWithUrls = data.map(photo => {
        if (photo.file_path) {
          const { data: { publicUrl } } = supabase.storage
            .from('wedding-photos')
            .getPublicUrl(photo.file_path)
          return { ...photo, photo_url: publicUrl }
        }
        return photo
      })
      setPhotos(photosWithUrls)
    } else {
      setPhotos([])
    }
  }

  const fetchRequests = async () => {
    const { data } = await supabase
      .from('special_requests')
      .select(`
        *,
        guests(first_name, last_name, email),
        events(name)
      `)
      .eq('guests.wedding_id', weddingId)
      .order('created_at', { ascending: false })

    setRequests(data || [])
  }

  const approvePhoto = async (photoId) => {
    try {
      const { error } = await supabase
        .from('photos')
        .update({ is_approved: true })
        .eq('id', photoId)

      if (error) throw error

      setPhotos(prev => prev.map(photo => 
        photo.id === photoId ? { ...photo, is_approved: true } : photo
      ))
      
      alert('Photo approved successfully!')
    } catch (error) {
      console.error('Error approving photo:', error)
      alert('Error approving photo')
    }
  }

  const rejectPhoto = async (photoId) => {
    try {
      const { error } = await supabase
        .from('photos')
        .delete()
        .eq('id', photoId)

      if (error) throw error

      setPhotos(prev => prev.filter(photo => photo.id !== photoId))
      
      alert('Photo rejected and deleted!')
    } catch (error) {
      console.error('Error rejecting photo:', error)
      alert('Error rejecting photo')
    }
  }

  const markRequestComplete = async (requestId) => {
    try {
      const { error } = await supabase
        .from('special_requests')
        .update({ status: 'completed' })
        .eq('id', requestId)

      if (error) throw error

      setRequests(prev => prev.map(request => 
        request.id === requestId ? { ...request, status: 'completed' } : request
      ))
      
      alert('Request marked as completed!')
    } catch (error) {
      console.error('Error updating request:', error)
      alert('Error updating request')
    }
  }

  if (!admin || !wedding) {
    return <div className="loading">Loading...</div>
  }

  return (
    <div className="manage-responses-container">
      <div className="manage-header">
        <div className="header-content">
          <button 
            onClick={() => navigate('/admin/dashboard')}
            className="back-button"
          >
            ← Back to Dashboard
          </button>
          <div className="wedding-info">
            <h1>Manage Responses</h1>
            <p>{wedding.bride_name} & {wedding.groom_name}</p>
          </div>
        </div>
      </div>

      <div className="manage-content">
        <div className="manage-tabs">
          <button 
            className={activeTab === 'rsvps' ? 'active' : ''}
            onClick={() => setActiveTab('rsvps')}
          >
            📋 RSVP Responses
          </button>
          <button 
            className={activeTab === 'photos' ? 'active' : ''}
            onClick={() => setActiveTab('photos')}
          >
            📷 Photos
          </button>
          <button 
            className={activeTab === 'requests' ? 'active' : ''}
            onClick={() => setActiveTab('requests')}
          >
            💌 Special Requests
          </button>
        </div>

        <div className="tab-content">
          {loading ? (
            <div className="loading">Loading data...</div>
          ) : (
            <>
              {activeTab === 'rsvps' && (
                <div className="rsvp-management">
                  <h2>RSVP Responses ({rsvps.length})</h2>
                  {rsvps.length === 0 ? (
                    <div className="empty-state">
                      <p>No RSVP responses yet.</p>
                    </div>
                  ) : (
                    <div className="responses-grid">
                      {rsvps.map(rsvp => (
                        <div key={rsvp.id} className="response-card">
                          <div className="response-header">
                            <h3>{rsvp.guests?.first_name} {rsvp.guests?.last_name}</h3>
                            <span className={`status-badge ${rsvp.status}`}>
                              {rsvp.status === 'attending' ? '✅ Attending' :
                               rsvp.status === 'not_attending' ? '❌ Not Attending' :
                               '❓ Maybe'}
                            </span>
                          </div>
                          <div className="response-details">
                            <p><strong>Event:</strong> {rsvp.events?.name}</p>
                            <p><strong>Date:</strong> {new Date(rsvp.events?.event_date).toLocaleString()}</p>
                            <p><strong>Email:</strong> {rsvp.guests?.email}</p>
                            {rsvp.status === 'attending' && (
                              <p><strong>Guest Count:</strong> {rsvp.guest_count}</p>
                            )}
                            {rsvp.notes && (
                              <div className="response-notes">
                                <strong>Notes:</strong>
                                <p>{rsvp.notes}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'photos' && (
                <div className="photo-management">
                  <h2>Guest Photos ({photos.length})</h2>
                  {photos.length === 0 ? (
                    <div className="empty-state">
                      <p>No photos uploaded yet.</p>
                    </div>
                  ) : (
                    <div className="photos-grid">
                      {photos.map(photo => (
                        <div key={photo.id} className="photo-card">
                          <div className="photo-image">
                            <img 
                              src={photo.photo_url} 
                              alt={photo.caption || 'Guest photo'} 
                              onError={(e) => {
                                e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDMwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIzMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjhGOUZBIi8+CjxwYXRoIGQ9Ik0xNTAgNzVMMTI1IDEyNUgxNzVMMTUwIDc1WiIgZmlsbD0iIzZDNzU3RCIvPgo8Y2lyY2xlIGN4PSIxMjAiIGN5PSI4NSIgcj0iMTAiIGZpbGw9IiM2Qzc1N0QiLz4KPHRLEHT4gZmlsbD0iIzZDNzU3RCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiB4PSIxNTAiIHk9IjE2MCI+UGhvdG8gbm90IGF2YWlsYWJsZTwvdGV4dD4KPC9zdmc+'
                                e.target.alt = 'Photo not available'
                              }}
                              loading="lazy"
                            />
                          </div>
                          <div className="photo-details">
                            <h4>{photo.guests?.first_name} {photo.guests?.last_name}</h4>
                            <p className="photo-event">{photo.events?.name}</p>
                            <p className="photo-caption">{photo.caption}</p>
                            <p className="photo-date">
                              {new Date(photo.uploaded_at).toLocaleDateString()}
                            </p>
                            <div className={`approval-status ${photo.is_approved ? 'approved' : 'pending'}`}>
                              {photo.is_approved ? '✅ Approved' : '⏳ Pending Approval'}
                            </div>
                            {!photo.is_approved && (
                              <div className="photo-actions">
                                <button 
                                  onClick={() => approvePhoto(photo.id)}
                                  className="approve-button"
                                >
                                  ✅ Approve
                                </button>
                                <button 
                                  onClick={() => rejectPhoto(photo.id)}
                                  className="reject-button"
                                >
                                  ❌ Reject
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'requests' && (
                <div className="requests-management">
                  <h2>Special Requests ({requests.length})</h2>
                  {requests.length === 0 ? (
                    <div className="empty-state">
                      <p>No special requests yet.</p>
                    </div>
                  ) : (
                    <div className="requests-list">
                      {requests.map(request => (
                        <div key={request.id} className="request-card">
                          <div className="request-header">
                            <h3>{request.guests?.first_name} {request.guests?.last_name}</h3>
                            <span className={`status-badge ${request.status || 'pending'}`}>
                              {request.status === 'completed' ? '✅ Completed' : '⏳ Pending'}
                            </span>
                          </div>
                          <div className="request-details">
                            <p><strong>Event:</strong> {request.events?.name}</p>
                            <p><strong>Email:</strong> {request.guests?.email}</p>
                            <p><strong>Request Type:</strong> {request.request_type}</p>
                            <div className="request-description">
                              <strong>Description:</strong>
                              <p>{request.description}</p>
                            </div>
                            <p className="request-date">
                              <strong>Submitted:</strong> {new Date(request.created_at).toLocaleDateString()}
                            </p>
                            {request.status !== 'completed' && (
                              <div className="request-actions">
                                <button 
                                  onClick={() => markRequestComplete(request.id)}
                                  className="complete-button"
                                >
                                  ✅ Mark Complete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ManageResponses