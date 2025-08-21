import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function AdminLogin() {
  const navigate = useNavigate()
  const [isFirstTime, setIsFirstTime] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    confirmPassword: ''
  })

  useEffect(() => {
    checkFirstTimeSetup()
  }, [])

  const checkFirstTimeSetup = async () => {
    try {
      const { data, error } = await supabase
        .from('administrators')
        .select('id')
        .limit(1)

      if (error) throw error
      
      setIsFirstTime(data.length === 0)
    } catch (error) {
      console.error('Error checking admin setup:', error)
      setIsFirstTime(true)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleFirstTimeSetup = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match')
      setSubmitting(false)
      return
    }

    if (formData.password.length < 8) {
      alert('Password must be at least 8 characters long')
      setSubmitting(false)
      return
    }

    try {
      const { data: admin, error } = await supabase
        .from('administrators')
        .insert({
          email: formData.email,
          password_hash: btoa(formData.password), // In production, use proper bcrypt
          first_name: formData.firstName,
          last_name: formData.lastName,
          is_super_admin: true
        })
        .select()
        .single()

      if (error) throw error

      // Store admin session
      localStorage.setItem('adminSession', JSON.stringify({
        id: admin.id,
        email: admin.email,
        firstName: admin.first_name,
        lastName: admin.last_name
      }))

      alert('Admin account created successfully!')
      navigate('/admin/dashboard')
    } catch (error) {
      console.error('Error creating admin:', error)
      alert('Error creating admin account. Email may already exist.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const { data: admin, error } = await supabase
        .from('administrators')
        .select('*')
        .eq('email', formData.email)
        .single()

      if (error || !admin) {
        alert('Invalid email or password')
        setSubmitting(false)
        return
      }

      // Simple password verification (in production, use proper bcrypt)
      if (admin.password_hash !== btoa(formData.password)) {
        alert('Invalid email or password')
        setSubmitting(false)
        return
      }

      // Store admin session
      localStorage.setItem('adminSession', JSON.stringify({
        id: admin.id,
        email: admin.email,
        firstName: admin.first_name,
        lastName: admin.last_name
      }))

      navigate('/admin/dashboard')
    } catch (error) {
      console.error('Error logging in:', error)
      alert('Login failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="loading">Checking system setup...</div>
  }

  return (
    <div className="admin-login-container">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <h1>🎊 WeddingPro Admin</h1>
          <p>{isFirstTime ? 'Welcome! Let\'s set up your admin account.' : 'Login to your admin dashboard'}</p>
        </div>

        <form onSubmit={isFirstTime ? handleFirstTimeSetup : handleLogin} className="admin-form">
          {isFirstTime && (
            <>
              <h2>Create Your Admin Account</h2>
              <div className="form-row">
                <input
                  type="text"
                  placeholder="First Name"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  required
                />
              </div>
            </>
          )}

          {!isFirstTime && <h2>Admin Login</h2>}

          <input
            type="email"
            placeholder="Admin Email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            required
            minLength={isFirstTime ? "8" : "1"}
          />

          {isFirstTime && (
            <input
              type="password"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              required
              minLength="8"
            />
          )}

          <button type="submit" disabled={submitting} className="admin-submit-button">
            {submitting ? 'Processing...' : (isFirstTime ? 'Create Admin Account' : 'Login to Dashboard')}
          </button>
        </form>

        <div className="admin-info">
          <h3>Administrator Features</h3>
          <ul>
            <li>Setup wedding details and events</li>
            <li>Manage guest list and invitations</li>
            <li>Monitor RSVPs and special requests</li>
            <li>Approve photos and manage content</li>
            <li>Send automated email invitations</li>
          </ul>
        </div>

        <div className="back-to-app">
          <button onClick={() => navigate('/')} className="back-button">
            ← Back to Wedding App
          </button>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin