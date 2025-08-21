import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function Landing() {
  const [inviteCode, setInviteCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const { data: wedding, error } = await supabase
        .from('weddings')
        .select('*')
        .eq('invitation_code', inviteCode)
        .eq('is_active', true)
        .single()

      if (error) {
        setError('Invalid invitation code. Please check and try again.')
        return
      }

      navigate(`/wedding/${wedding.id}`, { state: { wedding } })
    } catch (err) {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="landing-container">
      <div className="landing-content">
        <h1>Welcome to WeddingPro</h1>
        <p>Your Wedding Planning Companion</p>
        
        <div className="invite-form">
          <h2>Guest Access</h2>
          <p>Access your wedding invitation and RSVP using your email address</p>
          <button 
            onClick={() => navigate('/guest/login')}
            className="guest-login-button"
          >
            🎊 Guest Login
          </button>
        </div>

        <div className="features">
          <h3>What you can do:</h3>
          <ul>
            <li>📅 RSVP for wedding events</li>
            <li>🍽️ Submit special requests</li>
            <li>📸 Upload and share photos</li>
            <li>💌 Stay updated with notifications</li>
          </ul>
        </div>

        <div className="admin-access">
          <button 
            onClick={() => navigate('/admin/login')}
            className="admin-login-button"
          >
            👑 Admin Login
          </button>
          <p className="admin-note">For wedding hosts and administrators</p>
        </div>
      </div>
    </div>
  )
}

export default Landing