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
          <h2>Enter Your Invitation Code</h2>
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Enter invitation code"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              required
              disabled={loading}
            />
            <button type="submit" disabled={loading || !inviteCode.trim()}>
              {loading ? 'Checking...' : 'Continue'}
            </button>
          </form>
          {error && <p className="error-message">{error}</p>}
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
      </div>
    </div>
  )
}

export default Landing