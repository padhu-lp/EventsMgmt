import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useGuestAuth } from '../hooks/useGuestAuth'

function PhotoUpload() {
  const { weddingId } = useParams()
  const navigate = useNavigate()
  const { guest, loading: authLoading, logout } = useGuestAuth(weddingId)
  const [events, setEvents] = useState([])
  const [photos, setPhotos] = useState([])
  const [uploadData, setUploadData] = useState({
    files: [],
    eventId: '',
    caption: ''
  })
  const [uploading, setUploading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPhotos, setTotalPhotos] = useState(0)
  const [loading, setLoading] = useState(false)
  
  const PHOTOS_PER_PAGE = 10

  useEffect(() => {
    if (guest) {
      fetchEvents()
      fetchGuestPhotos()
    }
  }, [guest, currentPage])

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

  const fetchGuestPhotos = async () => {
    try {
      setLoading(true)
      
      // Get total count for pagination
      const { count } = await supabase
        .from('photos')
        .select('*', { count: 'exact', head: true })
        .eq('guest_id', guest.id)

      setTotalPhotos(count || 0)

      // Get paginated photos
      const { data } = await supabase
        .from('photos')
        .select(`
          *,
          events(name)
        `)
        .eq('guest_id', guest.id)
        .order('uploaded_at', { ascending: false })
        .range(
          (currentPage - 1) * PHOTOS_PER_PAGE,
          currentPage * PHOTOS_PER_PAGE - 1
        )

      // Generate public URLs for photos that don't have them
      if (data) {
        const photosWithUrls = data.map(photo => {
          if (photo.file_path && !photo.photo_url) {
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
    } catch (error) {
      console.error('Error fetching photos:', error)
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
            photo_url: publicUrl,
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
      
      // Reset to first page and refresh photos
      setCurrentPage(1)
      await fetchGuestPhotos()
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
      
      // Refresh photos and adjust page if needed
      const totalPages = Math.ceil((totalPhotos - 1) / PHOTOS_PER_PAGE)
      if (currentPage > totalPages && currentPage > 1) {
        setCurrentPage(currentPage - 1)
      } else {
        await fetchGuestPhotos()
      }
    } catch (error) {
      console.error('Delete error:', error)
      alert('Error deleting photo. Please try again.')
    }
  }

  if (authLoading) {
    return <div className="loading">Authenticating...</div>
  }

  if (!guest) {
    return <div className="loading">Redirecting to login...</div>
  }

  const totalPages = Math.ceil(totalPhotos / PHOTOS_PER_PAGE)

  return (
    <div className="photo-container">
      <div className="photo-header">
        <h1>Photo Upload</h1>
        <p>Welcome back, {guest.first_name} {guest.last_name}!</p>
        <div className="header-actions">
          <button 
            onClick={() => navigate(`/wedding/${weddingId}`)}
            className="back-button"
          >
            ← Back to Wedding Details
          </button>
          <button 
            onClick={logout}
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
          <div className="gallery-header">
            <h2>Your Uploaded Photos</h2>
            {totalPhotos > 0 && (
              <p className="photo-count">
                {totalPhotos} photo{totalPhotos !== 1 ? 's' : ''} total
              </p>
            )}
          </div>

          {loading ? (
            <div className="loading">Loading photos...</div>
          ) : totalPhotos === 0 ? (
            <p className="no-photos">No photos uploaded yet. Start by uploading your first photo!</p>
          ) : (
            <>
              <div className="photos-grid">
                {photos.map(photo => (
                  <div key={photo.id} className="photo-card">
                    <div className="photo-image-container">
                      <img 
                        src={`${supabase.storage.from('wedding-photos').getPublicUrl(photo.file_path).data.publicUrl}`}
                        alt={photo.original_filename}
                        className="photo-thumbnail"
                      />
                    </div>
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

              {totalPages > 1 && (
                <div className="pagination">
                  <button 
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="pagination-button"
                  >
                    ← Previous
                  </button>
                  
                  <div className="pagination-info">
                    <span>Page {currentPage} of {totalPages}</span>
                  </div>
                  
                  <button 
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="pagination-button"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default PhotoUpload