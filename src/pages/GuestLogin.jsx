import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { sendGuestToken } from '../services/supabaseEmailService'

function GuestLogin() {
  const navigate = useNavigate()
  const [step, setStep] = useState('email') // 'email' or 'token'
  const [formData, setFormData] = useState({
    email: '',
    token: ''
  })
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [guest, setGuest] = useState(null)
  const [wedding, setWedding] = useState(null)
  const [error, setError] = useState('')
  const [tokenSent, setTokenSent] = useState(false)
  const tokenInputRef = useRef(null)

  useEffect(() => {
    // Check if guest is already authenticated
    const guestSession = localStorage.getItem('guestSession')
    if (guestSession) {
      const guestData = JSON.parse(guestSession)
      navigate(`/wedding/${guestData.wedding_id}`)
    }
  }, [navigate])

  useEffect(() => {
    // Auto-focus token input when token step is shown
    if (step === 'token' && tokenInputRef.current) {
      setTimeout(() => {
        tokenInputRef.current.focus()
      }, 100)
    }
  }, [step])

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Check if guest exists with this email
      const { data: guestData, error: guestError } = await supabase
        .from('guests')
        .select(`
          *,
          weddings:wedding_id (*)
        `)
        .eq('email', formData.email.toLowerCase())
        .single()

      if (guestError || !guestData) {
        setError('Email not found in our guest list. Please check your email or contact the wedding organizers.')
        setLoading(false)
        return
      }

      setGuest(guestData)
      setWedding(guestData.weddings)

      // Generate 4-digit token
      const token = Math.floor(1000 + Math.random() * 9000).toString()
      const expiresAt = new Date()
      expiresAt.setMinutes(expiresAt.getMinutes() + 15) // Token expires in 15 minutes

      // Store token in database
      const { error: tokenError } = await supabase
        .from('guest_tokens')
        .insert({
          guest_id: guestData.id,
          token: token,
          expires_at: expiresAt.toISOString(),
          used: false
        })

      if (tokenError) {
        console.error('Error creating token:', tokenError)
        setError('Failed to generate authentication token. Please try again.')
        setLoading(false)
        return
      }

      // Send token via email
      setSending(true)
      const emailResult = await sendGuestToken(guestData, guestData.weddings, token)
      setSending(false)

      if (emailResult.success) {
        setTokenSent(true)
        setStep('token')
        setError('')
      } else {
        setError('Failed to send authentication code. Please try again.')
      }

    } catch (error) {
      console.error('Error during email verification:', error)
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleTokenSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Verify token
      const { data: tokenData, error: tokenError } = await supabase
        .from('guest_tokens')
        .select('*')
        .eq('guest_id', guest.id)
        .eq('token', formData.token)
        .eq('used', false)
        .gte('expires_at', new Date().toISOString())
        .single()

      if (tokenError || !tokenData) {
        setError('Invalid or expired token. Please request a new one.')
        setLoading(false)
        return
      }

      // Mark token as used
      await supabase
        .from('guest_tokens')
        .update({ used: true })
        .eq('id', tokenData.id)

      // Mark guest as authenticated and email verified
      await supabase
        .from('guests')
        .update({ 
          is_authenticated: true,
          is_email_verified: true 
        })
        .eq('id', guest.id)

      // Store guest session
      const guestSession = {
        id: guest.id,
        email: guest.email,
        first_name: guest.first_name,
        last_name: guest.last_name,
        wedding_id: guest.wedding_id,
        authenticated_at: new Date().toISOString()
      }
      localStorage.setItem('guestSession', JSON.stringify(guestSession))

      // Redirect to wedding page
      navigate(`/wedding/${guest.wedding_id}`)

    } catch (error) {
      console.error('Error during token verification:', error)
      setError('An error occurred during authentication. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResendToken = async () => {
    if (!guest || !wedding) return

    setSending(true)
    setError('')

    try {
      // Generate new 4-digit token
      const token = Math.floor(1000 + Math.random() * 9000).toString()
      const expiresAt = new Date()
      expiresAt.setMinutes(expiresAt.getMinutes() + 15)

      // Invalidate old tokens for this guest
      await supabase
        .from('guest_tokens')
        .update({ used: true })
        .eq('guest_id', guest.id)
        .eq('used', false)

      // Store new token
      await supabase
        .from('guest_tokens')
        .insert({
          guest_id: guest.id,
          token: token,
          expires_at: expiresAt.toISOString(),
          used: false
        })

      // Send new token via email
      const emailResult = await sendGuestToken(guest, wedding, token)

      if (emailResult.success) {
        setTokenSent(true)
        setError('')
      } else {
        setError('Failed to resend authentication code. Please try again.')
      }

    } catch (error) {
      console.error('Error resending token:', error)
      setError('Failed to resend authentication code. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const handleBackToEmail = () => {
    setStep('email')
    setGuest(null)
    setWedding(null)
    setTokenSent(false)
    setFormData({ email: formData.email, token: '' })
    setError('')
  }

  return (
    <div className="guest-login-container">
      <div className="guest-login-card">
        <div className="login-header">
          <h1>Welcome!</h1>
          <p>Access your wedding invitation and RSVP</p>
        </div>

        {step === 'email' && (
          <div className="email-step">
            <h2>Enter Your Email</h2>
            <p>Please enter the email address you received your invitation at</p>

            <form onSubmit={handleEmailSubmit} className="login-form">
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="your.email@example.com"
                  required
                  disabled={loading || sending}
                />
              </div>

              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading || sending}
                className="submit-button"
              >
                {loading ? 'Verifying...' : sending ? 'Sending Code...' : 'Continue'}
              </button>
            </form>
          </div>
        )}

        {step === 'token' && (
          <div className="token-step">
            <h2>Enter Authentication Code</h2>
            <p>
              We've sent a 4-digit code to <strong>{formData.email}</strong>
              {tokenSent && (
                <span className="success-text"> ✓ Code sent!</span>
              )}
            </p>

            <form onSubmit={handleTokenSubmit} className="login-form">
              <div className="form-group">
                <label htmlFor="token">4-Digit Code</label>
                <input
                  type="text"
                  id="token"
                  ref={tokenInputRef}
                  value={formData.token}
                  onChange={(e) => setFormData({ ...formData, token: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                  maxLength="4"
                  pattern="[0-9]{4}"
                  required
                  disabled={loading}
                  className="token-input"
                  autoComplete="one-time-code"
                />
              </div>

              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <button 
                type="submit" 
                disabled={loading || formData.token.length !== 4}
                className="submit-button"
              >
                {loading ? 'Verifying...' : 'Access Wedding'}
              </button>
            </form>

            <div className="token-actions">
              <button 
                onClick={handleResendToken}
                disabled={sending}
                className="resend-button"
              >
                {sending ? 'Sending...' : 'Resend Code'}
              </button>
              
              <button 
                onClick={handleBackToEmail}
                className="back-button"
              >
                ← Change Email
              </button>
            </div>

            <div className="token-info">
              <p>Code expires in 15 minutes</p>
              <p>Check your spam folder if you don't see the email</p>
            </div>
          </div>
        )}

        <div className="login-footer">
          <p>Need help? Contact the wedding organizers</p>
        </div>
      </div>
    </div>
  )
}

export default GuestLogin