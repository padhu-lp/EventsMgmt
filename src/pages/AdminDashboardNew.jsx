import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function AdminDashboardNew() {
  const navigate = useNavigate()
  const [admin, setAdmin] = useState(null)
  const [wedding, setWedding] = useState(null)
  const [stats, setStats] = useState({})
  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(true)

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
    fetchDashboardData(adminData.id)
  }

  const fetchDashboardData = async (adminId) => {
    try {
      // Check if admin has a wedding setup
      const { data: weddingData } = await supabase
        .from('weddings')
        .select('*')
        .eq('admin_id', adminId)
        .single()

      setWedding(weddingData)

      if (weddingData) {
        // Fetch statistics
        const [guestCount, rsvpCount, requestCount, photoCount] = await Promise.all([
          supabase.from('guests').select('id', { count: 'exact' }).eq('wedding_id', weddingData.id),
          supabase.from('rsvp_responses').select('id', { count: 'exact' }).eq('guest_id', supabase.from('guests').select('id').eq('wedding_id', weddingData.id)),
          supabase.from('special_requests').select('id', { count: 'exact' }).eq('guest_id', supabase.from('guests').select('id').eq('wedding_id', weddingData.id)),
          supabase.from('photos').select('id', { count: 'exact' }).eq('wedding_id', weddingData.id)
        ])

        setStats({
          totalGuests: guestCount.count || 0,
          totalRSVPs: rsvpCount.count || 0,
          totalRequests: requestCount.count || 0,
          totalPhotos: photoCount.count || 0
        })
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('adminSession')
    navigate('/admin/login')
  }

  const navigateToSetup = () => {
    navigate('/admin/setup')
  }

  const navigateToGuests = () => {
    navigate('/admin/guests')
  }

  const navigateToManagement = () => {
    if (wedding) {
      navigate(`/admin/manage/${wedding.id}`)
    }
  }

  if (loading) {
    return <div className="loading">Loading admin dashboard...</div>
  }

  return (
    <div className="admin-dashboard-container">
      <div className="admin-nav">
        <div className="admin-nav-header">
          <h1>🎊 WeddingPro Admin</h1>
          <p>Welcome, {admin?.firstName} {admin?.lastName}</p>
        </div>
        <div className="admin-nav-actions">
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>
      </div>

      <div className="admin-main-content">
        {!wedding ? (
          <div className="setup-prompt">
            <div className="setup-card">
              <h2>🎉 Let's Set Up Your Wedding!</h2>
              <p>Welcome to WeddingPro! To get started, you'll need to set up your wedding details.</p>
              
              <div className="setup-steps">
                <div className="setup-step">
                  <span className="step-number">1</span>
                  <div className="step-content">
                    <h3>Wedding Setup</h3>
                    <p>Configure bride & groom names, venue, dates, and events</p>
                  </div>
                </div>
                <div className="setup-step">
                  <span className="step-number">2</span>
                  <div className="step-content">
                    <h3>Guest Management</h3>
                    <p>Add your guest list and send email invitations</p>
                  </div>
                </div>
                <div className="setup-step">
                  <span className="step-number">3</span>
                  <div className="step-content">
                    <h3>Go Live!</h3>
                    <p>Your guests can RSVP, upload photos, and submit requests</p>
                  </div>
                </div>
              </div>

              <button onClick={navigateToSetup} className="setup-button">
                🛠️ Start Wedding Setup
              </button>
            </div>
          </div>
        ) : (
          <div className="dashboard-content">
            <div className="wedding-summary">
              <h2>{wedding.title}</h2>
              <p className="wedding-couple">{wedding.bride_name} & {wedding.groom_name}</p>
              <p className="wedding-date">{new Date(wedding.wedding_date).toLocaleDateString()}</p>
              <p className="wedding-venue">{wedding.venue_name}</p>
            </div>

            <div className="dashboard-stats">
              <div className="stat-card">
                <h3>{stats.totalGuests}</h3>
                <p>Total Guests</p>
              </div>
              <div className="stat-card">
                <h3>{stats.totalRSVPs}</h3>
                <p>RSVP Responses</p>
              </div>
              <div className="stat-card">
                <h3>{stats.totalRequests}</h3>
                <p>Special Requests</p>
              </div>
              <div className="stat-card">
                <h3>{stats.totalPhotos}</h3>
                <p>Photos Uploaded</p>
              </div>
            </div>

            <div className="dashboard-actions">
              <div className="action-grid">
                <button onClick={navigateToSetup} className="dashboard-action-button setup">
                  <span className="action-icon">⚙️</span>
                  <div className="action-content">
                    <h3>Wedding Setup</h3>
                    <p>Modify wedding details and events</p>
                  </div>
                </button>

                <button onClick={navigateToGuests} className="dashboard-action-button guests">
                  <span className="action-icon">👥</span>
                  <div className="action-content">
                    <h3>Guest Management</h3>
                    <p>Add guests and send invitations</p>
                  </div>
                </button>

                <button onClick={navigateToManagement} className="dashboard-action-button manage">
                  <span className="action-icon">📊</span>
                  <div className="action-content">
                    <h3>Manage Responses</h3>
                    <p>View RSVPs, requests, and photos</p>
                  </div>
                </button>

                <button onClick={() => window.open(`/wedding/${wedding.id}`, '_blank')} className="dashboard-action-button preview">
                  <span className="action-icon">👀</span>
                  <div className="action-content">
                    <h3>Preview Wedding</h3>
                    <p>View your public wedding page</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="quick-info">
              <h3>Quick Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <strong>Invitation Code:</strong>
                  <span className="invitation-code">{wedding.invitation_code}</span>
                </div>
                <div className="info-item">
                  <strong>Setup Status:</strong>
                  <span className={`status ${wedding.is_setup_complete ? 'complete' : 'incomplete'}`}>
                    {wedding.is_setup_complete ? 'Complete' : 'Incomplete'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminDashboardNew