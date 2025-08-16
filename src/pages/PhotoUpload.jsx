import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function PhotoUpload() {
  const { weddingId } = useParams()
  const navigate = useNavigate()
  const [guest, setGuest] = useState(null)
  const [events, setEvents] = useState([])
  const [photos, setPhotos] = useState([])
  const [uploadData, setUploadData] = useState({
    files: [],
    eventId: '',
    caption: ''
  })
  const [authData, setAuthData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    isLogin: true
  })
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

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

  const fetchGuestPhotos = async (guestId) => {
    try {
      const { data } = await supabase
        .from('photos')
        .select(`
          *,
          events(name)
        `)
        .eq('guest_id', guestId)
        .order('uploaded_at', { ascending: false })

      setPhotos(data || [])
    } catch (error) {
      console.error('Error fetching photos:', error)
    }
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (authData.isLogin) {
        // Login existing guest
        const { data: existingGuest } = await supabase
          .from('guests')
          .select('*')
          .eq('wedding_id', weddingId)
          .eq('email', authData.email)
          .single()

        if (!existingGuest) {
          alert('Email not found. Please register first or check your email.')
          return
        }

        // Simple password verification (in production, use proper hashing)
        if (existingGuest.password_hash !== btoa(authData.password)) {
          alert('Incorrect password. Please try again.')
          return
        }

        setGuest(existingGuest)
        await fetchGuestPhotos(existingGuest.id)
      } else {
        // Register new guest
        if (authData.password !== authData.confirmPassword) {
          alert('Passwords do not match.')
          return
        }

        if (authData.password.length < 6) {
          alert('Password must be at least 6 characters long.')
          return
        }

        const { data: existingGuest } = await supabase
          .from('guests')
          .select('*')
          .eq('wedding_id', weddingId)
          .eq('email', authData.email)
          .single()

        if (existingGuest && existingGuest.password_hash) {
          alert('Email already registered. Please login instead.')
          return
        }

        // Create or update guest with password
        const { data: newGuest, error } = await supabase
          .from('guests')
          .upsert({
            wedding_id: weddingId,
            email: authData.email,
            password_hash: btoa(authData.password),
            first_name: authData.email.split('@')[0],
            last_name: '',
            is_authenticated: true
          }, {
            onConflict: 'wedding_id,email'
          })
          .select()
          .single()

        if (error) throw error
        setGuest(newGuest)
        alert('Registration successful! You can now upload photos.')
      }
    } catch (error) {
      console.error('Authentication error:', error)
      alert('Authentication failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files)
    const validFiles = selectedFiles.filter(file => {
      const isImage = file.type.startsWith('image/')
      const isUnder10MB = file.size <= 10 * 1024 * 1024
      
      if (!isImage) {
        alert(`${file.name} is not an image file.`)
        return false
      }
      if (!isUnder10MB) {
        alert(`${file.name} is too large. Please select files under 10MB.`)
        return false
      }
      return true
    })

    setUploadData(prev => ({ ...prev, files: validFiles }))
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    if (uploadData.files.length === 0) {
      alert('Please select at least one photo to upload.')
      return
    }

    setUploading(true)

    try {
      const uploadPromises = uploadData.files.map(async (file) => {
        const fileExt = file.name.split('.').pop()
        const fileName = `${guest.id}_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `${weddingId}/${fileName}`

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('wedding-photos')
          .upload(filePath, file)

        if (uploadError) throw uploadError

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('wedding-photos')
          .getPublicUrl(filePath)

        // Save photo metadata to database
        const { error: dbError } = await supabase
          .from('photos')
          .insert({
            guest_id: guest.id,
            wedding_id: weddingId,
            event_id: uploadData.eventId || null,
            filename: fileName,
            original_filename: file.name,
            file_path: filePath,
            file_size: file.size,
            mime_type: file.type,
            caption: uploadData.caption,
            is_approved: false
          })

        if (dbError) throw dbError

        return publicUrl
      })

      await Promise.all(uploadPromises)
      
      alert(`Successfully uploaded ${uploadData.files.length} photo(s)!`)
      setUploadData({ files: [], eventId: '', caption: '' })
      
      // Reset file input
      const fileInput = document.querySelector('input[type="file"]')
      if (fileInput) fileInput.value = ''
      
      await fetchGuestPhotos(guest.id)
    } catch (error) {
      console.error('Upload error:', error)
      alert('Error uploading photos. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const deletePhoto = async (photo) => {
    if (!confirm('Are you sure you want to delete this photo?')) return

    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('wedding-photos')
        .remove([photo.file_path])

      if (storageError) throw storageError

      // Delete from database
      const { error: dbError } = await supabase
        .from('photos')
        .delete()
        .eq('id', photo.id)

      if (dbError) throw dbError

      alert('Photo deleted successfully.')
      await fetchGuestPhotos(guest.id)
    } catch (error) {
      console.error('Delete error:', error)
      alert('Error deleting photo. Please try again.')
    }
  }

  if (!guest) {
    return (
      <div className="photo-container">
        <div className="photo-header">
          <h1>Photo Upload</h1>
          <p>Please login or register to upload and manage your photos</p>
          <button 
            onClick={() => navigate(`/wedding/${weddingId}`)}
            className="back-button"
          >
            ← Back to Wedding Details
          </button>
        </div>

        <div className="auth-container">
          <div className="auth-toggle">
            <button 
              className={authData.isLogin ? 'active' : ''}
              onClick={() => setAuthData(prev => ({ ...prev, isLogin: true }))}
            >
              Login
            </button>
            <button 
              className={!authData.isLogin ? 'active' : ''}
              onClick={() => setAuthData(prev => ({ ...prev, isLogin: false }))}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuth} className="auth-form">
            <h2>{authData.isLogin ? 'Login to Your Account' : 'Create Your Account'}</h2>
            
            <input
              type="email"
              placeholder="Email Address"
              value={authData.email}
              onChange={(e) => setAuthData(prev => ({ ...prev, email: e.target.value }))}
              required
            />
            
            <input
              type="password"
              placeholder="Password"
              value={authData.password}
              onChange={(e) => setAuthData(prev => ({ ...prev, password: e.target.value }))}
              required
              minLength="6"
            />
            
            {!authData.isLogin && (
              <input
                type="password"
                placeholder="Confirm Password"
                value={authData.confirmPassword}
                onChange={(e) => setAuthData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                required
                minLength="6"
              />
            )}
            
            <button type="submit" disabled={loading} className="submit-button">
              {loading ? 'Processing...' : (authData.isLogin ? 'Login' : 'Register')}
            </button>
          </form>

          <div className="auth-info">
            <p><strong>For photo uploads:</strong></p>
            <ul>
              <li>Create a secure password to protect your photos</li>
              <li>You can upload multiple photos at once</li>
              <li>Supported formats: JPG, PNG, GIF</li>
              <li>Maximum file size: 10MB per photo</li>
            </ul>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="photo-container">
      <div className="photo-header">
        <h1>Photo Upload</h1>
        <p>Welcome back, {guest.first_name || guest.email}!</p>
        <div className="header-actions">
          <button 
            onClick={() => navigate(`/wedding/${weddingId}`)}
            className="back-button"
          >
            ← Back to Wedding Details
          </button>
          <button 
            onClick={() => setGuest(null)}
            className="logout-button"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="photo-content">
        <div className="upload-section">
          <h2>Upload New Photos</h2>
          <form onSubmit={handleUpload} className="upload-form">
            <div className="form-group">
              <label>Select Photos</label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileSelect}
                className="file-input"
              />
              {uploadData.files.length > 0 && (
                <p className="file-count">{uploadData.files.length} file(s) selected</p>
              )}
            </div>

            <div className="form-group">
              <label>Related Event (Optional)</label>
              <select
                value={uploadData.eventId}
                onChange={(e) => setUploadData(prev => ({ ...prev, eventId: e.target.value }))}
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
              <label>Caption (Optional)</label>
              <textarea
                placeholder="Add a caption for these photos..."
                value={uploadData.caption}
                onChange={(e) => setUploadData(prev => ({ ...prev, caption: e.target.value }))}
                rows="3"
              />
            </div>

            <button type="submit" disabled={uploading || uploadData.files.length === 0} className="submit-button">
              {uploading ? 'Uploading...' : `Upload ${uploadData.files.length} Photo(s)`}
            </button>
          </form>
        </div>

        <div className="photos-gallery">
          <h2>Your Uploaded Photos</h2>
          {photos.length === 0 ? (
            <p className="no-photos">No photos uploaded yet. Start by uploading your first photo!</p>
          ) : (
            <div className="photos-grid">
              {photos.map(photo => (
                <div key={photo.id} className="photo-card">
                  <img 
                    src={`${supabase.storage.from('wedding-photos').getPublicUrl(photo.file_path).data.publicUrl}`}
                    alt={photo.original_filename}
                    className="photo-thumbnail"
                  />
                  <div className="photo-info">
                    <p className="photo-filename">{photo.original_filename}</p>
                    {photo.events && <p className="photo-event">{photo.events.name}</p>}
                    {photo.caption && <p className="photo-caption">{photo.caption}</p>}
                    <div className="photo-meta">
                      <span className={`approval-status ${photo.is_approved ? 'approved' : 'pending'}`}>
                        {photo.is_approved ? 'Approved' : 'Pending Approval'}
                      </span>
                      <span className="upload-date">
                        {new Date(photo.uploaded_at).toLocaleDateString()}
                      </span>
                    </div>
                    <button 
                      onClick={() => deletePhoto(photo)}
                      className="delete-button"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default PhotoUpload