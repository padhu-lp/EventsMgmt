import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { sendWeddingInvitation } from '../services/supabaseEmailService'

function GuestManagement() {
  const navigate = useNavigate()
  const [admin, setAdmin] = useState(null)
  const [wedding, setWedding] = useState(null)
  const [guests, setGuests] = useState([])
  const [newGuest, setNewGuest] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    plusOneName: '',
    dietaryRestrictions: ''
  })
  const [bulkGuests, setBulkGuests] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [activeTab, setActiveTab] = useState('add-guest')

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
    fetchWeddingAndGuests(adminData.id)
  }

  const fetchWeddingAndGuests = async (adminId) => {
    try {
      // Get admin's wedding
      const { data: weddingData } = await supabase
        .from('weddings')
        .select('*')
        .eq('admin_id', adminId)
        .single()

      if (!weddingData) {
        alert('Please set up your wedding details first!')
        navigate('/admin/setup')
        return
      }

      setWedding(weddingData)

      // Get existing guests
      const { data: guestsData } = await supabase
        .from('guests')
        .select('*')
        .eq('wedding_id', weddingData.id)
        .order('created_at', { ascending: false })

      setGuests(guestsData || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setNewGuest(prev => ({ ...prev, [field]: value }))
  }

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const handleAddGuest = async (e) => {
    e.preventDefault()
    setSaving(true)

    if (!validateEmail(newGuest.email)) {
      alert('Please enter a valid email address')
      setSaving(false)
      return
    }

    try {
      // Check if guest already exists
      const { data: existingGuest } = await supabase
        .from('guests')
        .select('id')
        .eq('wedding_id', wedding.id)
        .eq('email', newGuest.email)
        .single()

      if (existingGuest) {
        alert('A guest with this email already exists!')
        setSaving(false)
        return
      }

      // Add new guest
      const { data: guest, error } = await supabase
        .from('guests')
        .insert({
          wedding_id: wedding.id,
          email: newGuest.email,
          first_name: newGuest.firstName,
          last_name: newGuest.lastName,
          phone_number: newGuest.phoneNumber || null,
          plus_one_name: newGuest.plusOneName || null,
          dietary_restrictions: newGuest.dietaryRestrictions || null,
          invitation_sent: false,
          is_email_verified: false
        })
        .select()
        .single()

      if (error) throw error

      // Send invitation email
      await sendInvitationEmail(guest)

      // Reset form and refresh list
      setNewGuest({
        firstName: '', lastName: '', email: '', phoneNumber: '', 
        plusOneName: '', dietaryRestrictions: ''
      })
      await fetchWeddingAndGuests(admin.id)

      alert('Guest added and invitation sent successfully!')
    } catch (error) {
      console.error('Error adding guest:', error)
      alert('Error adding guest. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleBulkAdd = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      const lines = bulkGuests.trim().split('\n')
      const guestData = []
      
      for (const line of lines) {
        const parts = line.split(',').map(part => part.trim())
        if (parts.length >= 3) {
          const [firstName, lastName, email, phoneNumber = '', plusOneName = ''] = parts
          
          if (validateEmail(email)) {
            // Check if guest already exists
            const { data: existingGuest } = await supabase
              .from('guests')
              .select('id')
              .eq('wedding_id', wedding.id)
              .eq('email', email)
              .single()

            if (!existingGuest) {
              guestData.push({
                wedding_id: wedding.id,
                email,
                first_name: firstName,
                last_name: lastName,
                phone_number: phoneNumber || null,
                plus_one_name: plusOneName || null,
                invitation_sent: false,
                is_email_verified: false
              })
            }
          }
        }
      }

      if (guestData.length === 0) {
        alert('No valid guest data found or all guests already exist!')
        setSaving(false)
        return
      }

      // Insert guests in bulk
      const { data: newGuests, error } = await supabase
        .from('guests')
        .insert(guestData)
        .select()

      if (error) throw error

      // Send invitation emails to all new guests
      for (const guest of newGuests) {
        await sendInvitationEmail(guest)
      }

      setBulkGuests('')
      await fetchWeddingAndGuests(admin.id)

      alert(`${newGuests.length} guests added and invitations sent successfully!`)
    } catch (error) {
      console.error('Error adding bulk guests:', error)
      alert('Error adding guests. Please check the format and try again.')
    } finally {
      setSaving(false)
    }
  }

  const sendInvitationEmail = async (guest) => {
    try {
      console.log(`Sending invitation email to: ${guest.email}`)
      
      // Send real email using EmailJS
      const emailResult = await sendWeddingInvitation(guest, wedding)
      
      if (emailResult.success) {
        // Update guest record to mark invitation as sent
        await supabase
          .from('guests')
          .update({
            invitation_sent: true,
            invitation_sent_at: new Date().toISOString()
          })
          .eq('id', guest.id)
        
        console.log(`✅ Email sent successfully to ${guest.email}`)
      } else {
        console.error(`❌ Failed to send email to ${guest.email}:`, emailResult.error)
        throw new Error(`Failed to send email: ${emailResult.error?.message || 'Unknown error'}`)
      }

    } catch (error) {
      console.error('Error sending invitation email:', error)
      throw error
    }
  }

  const resendInvitation = async (guest) => {
    setSending(true)
    try {
      await sendInvitationEmail(guest)
      await fetchWeddingAndGuests(admin.id)
      alert(`Invitation resent to ${guest.email}`)
    } catch (error) {
      console.error('Error resending invitation:', error)
      alert('Error resending invitation')
    } finally {
      setSending(false)
    }
  }

  const deleteGuest = async (guestId) => {
    if (!confirm('Are you sure you want to delete this guest? This will also delete all their RSVPs, requests, and photos.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('guests')
        .delete()
        .eq('id', guestId)

      if (error) throw error

      await fetchWeddingAndGuests(admin.id)
      alert('Guest deleted successfully')
    } catch (error) {
      console.error('Error deleting guest:', error)
      alert('Error deleting guest')
    }
  }

  if (loading) {
    return <div className="loading">Loading guest management...</div>
  }

  if (!wedding) {
    return (
      <div className="guest-management-container">
        <div className="setup-required">
          <h2>Wedding Setup Required</h2>
          <p>Please set up your wedding details before managing guests.</p>
          <button onClick={() => navigate('/admin/setup')} className="setup-button">
            Go to Wedding Setup
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="guest-management-container">
      <div className="guest-header">
        <h1>Guest Management</h1>
        <p>Manage your wedding guest list and send invitations</p>
        <div className="header-actions">
          <button onClick={() => navigate('/admin/dashboard')} className="back-button">
            ← Back to Dashboard
          </button>
        </div>
      </div>

      <div className="wedding-info">
        <h2>{wedding.title}</h2>
        <p>{wedding.bride_name} & {wedding.groom_name} • {new Date(wedding.wedding_date).toLocaleDateString()}</p>
        <p className="invitation-code">Invitation Code: <span>{wedding.invitation_code}</span></p>
      </div>

      <div className="guest-tabs">
        <button 
          className={activeTab === 'add-guest' ? 'active' : ''}
          onClick={() => setActiveTab('add-guest')}
        >
          Add Guest
        </button>
        <button 
          className={activeTab === 'bulk-add' ? 'active' : ''}
          onClick={() => setActiveTab('bulk-add')}
        >
          Bulk Add
        </button>
        <button 
          className={activeTab === 'guest-list' ? 'active' : ''}
          onClick={() => setActiveTab('guest-list')}
        >
          Guest List ({guests.length})
        </button>
      </div>

      <div className="guest-content">
        {activeTab === 'add-guest' && (
          <div className="add-guest-tab">
            <h2>Add New Guest</h2>
            <form onSubmit={handleAddGuest} className="guest-form">
              <div className="form-row">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    value={newGuest.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    value={newGuest.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email Address *</label>
                <input
                  type="email"
                  value={newGuest.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={newGuest.phoneNumber}
                  onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Plus One Name</label>
                <input
                  type="text"
                  value={newGuest.plusOneName}
                  onChange={(e) => handleInputChange('plusOneName', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Dietary Restrictions</label>
                <textarea
                  value={newGuest.dietaryRestrictions}
                  onChange={(e) => handleInputChange('dietaryRestrictions', e.target.value)}
                  rows="3"
                  placeholder="Any food allergies or dietary requirements"
                />
              </div>

              <button type="submit" disabled={saving} className="submit-button">
                {saving ? 'Adding Guest & Sending Invitation...' : 'Add Guest & Send Invitation'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'bulk-add' && (
          <div className="bulk-add-tab">
            <h2>Bulk Add Guests</h2>
            <div className="bulk-instructions">
              <h3>Format Instructions:</h3>
              <p>Enter one guest per line in the following format:</p>
              <code>FirstName, LastName, Email, PhoneNumber, PlusOneName</code>
              <p><strong>Example:</strong></p>
              <code>
                John, Smith, john@email.com, +1234567890, Jane Smith<br/>
                Sarah, Johnson, sarah@email.com, +0987654321<br/>
                Mike, Brown, mike@email.com
              </code>
              <p><em>Note: Phone and Plus One Name are optional</em></p>
            </div>

            <form onSubmit={handleBulkAdd} className="bulk-form">
              <div className="form-group">
                <label>Guest Data</label>
                <textarea
                  value={bulkGuests}
                  onChange={(e) => setBulkGuests(e.target.value)}
                  placeholder="John, Smith, john@email.com, +1234567890, Jane Smith&#10;Sarah, Johnson, sarah@email.com&#10;Mike, Brown, mike@email.com"
                  rows="10"
                  required
                />
              </div>

              <button type="submit" disabled={saving} className="submit-button">
                {saving ? 'Adding Guests & Sending Invitations...' : 'Add All Guests & Send Invitations'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'guest-list' && (
          <div className="guest-list-tab">
            <h2>Guest List</h2>
            {guests.length === 0 ? (
              <div className="empty-state">
                <p>No guests added yet. Start by adding your first guest!</p>
              </div>
            ) : (
              <div className="guest-table-container">
                <table className="guest-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Plus One</th>
                      <th>Invitation</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guests.map(guest => (
                      <tr key={guest.id}>
                        <td>{guest.first_name} {guest.last_name}</td>
                        <td>{guest.email}</td>
                        <td>{guest.phone_number || 'Not provided'}</td>
                        <td>{guest.plus_one_name || 'None'}</td>
                        <td>
                          <span className={`invitation-status ${guest.invitation_sent ? 'sent' : 'pending'}`}>
                            {guest.invitation_sent ? 'Sent' : 'Pending'}
                          </span>
                          {guest.invitation_sent_at && (
                            <div className="invitation-date">
                              {new Date(guest.invitation_sent_at).toLocaleDateString()}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`email-status ${guest.is_email_verified ? 'verified' : 'unverified'}`}>
                            {guest.is_email_verified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td>
                          <div className="guest-actions">
                            <button 
                              onClick={() => resendInvitation(guest)}
                              disabled={sending}
                              className="resend-button"
                            >
                              Resend
                            </button>
                            <button 
                              onClick={() => deleteGuest(guest.id)}
                              className="delete-button"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default GuestManagement