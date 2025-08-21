import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export const useGuestAuth = (requiredWeddingId) => {
  const [guest, setGuest] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    checkGuestAuth()
  }, [requiredWeddingId])

  const checkGuestAuth = () => {
    const guestSession = localStorage.getItem('guestSession')
    
    if (!guestSession) {
      // No guest session, redirect to login
      navigate('/guest/login')
      return
    }

    try {
      const guestData = JSON.parse(guestSession)
      
      // Check if session is for the correct wedding
      if (requiredWeddingId && guestData.wedding_id !== requiredWeddingId) {
        // Wrong wedding, clear session and redirect to login
        localStorage.removeItem('guestSession')
        navigate('/guest/login')
        return
      }

      // Check if session is not too old (24 hours)
      const authenticatedAt = new Date(guestData.authenticated_at)
      const now = new Date()
      const hoursOld = (now - authenticatedAt) / (1000 * 60 * 60)

      if (hoursOld > 24) {
        // Session expired, clear and redirect to login
        localStorage.removeItem('guestSession')
        navigate('/guest/login')
        return
      }

      setGuest(guestData)
    } catch (error) {
      console.error('Error parsing guest session:', error)
      localStorage.removeItem('guestSession')
      navigate('/guest/login')
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('guestSession')
    navigate('/guest/login')
  }

  return { guest, loading, logout }
}