import { supabase } from '../lib/supabase'

export const sendWeddingInvitation = async (guestData, weddingData) => {
  try {
    console.log('Sending wedding invitation via Supabase Edge Function to:', guestData.email)

    const { data, error } = await supabase.functions.invoke('send-wedding-email', {
      body: {
        guestData,
        weddingData,
        type: 'invitation'
      }
    })

    if (error) {
      console.error('Edge Function error:', error)
      throw error
    }

    console.log('Email sent successfully via Edge Function:', data)
    
    // Check if Resend returned an error (common in test mode)
    if (data.response && data.response.error) {
      console.warn('⚠️ Resend API Warning:', data.response.error)
      if (data.response.error.statusCode === 403) {
        console.log('📧 Email delivery blocked: Resend is in test mode. Only verified emails can receive messages.')
        return { 
          success: false, 
          error: 'Resend is in test mode. Please verify your domain at resend.com/domains to send to all recipients.',
          resendError: data.response.error
        }
      }
    }
    
    return { success: true, response: data }
  } catch (error) {
    console.error('Email sending failed:', error)
    return { success: false, error }
  }
}

export const sendBulkInvitations = async (guestsData, weddingData) => {
  const results = []
  
  for (const guest of guestsData) {
    try {
      const result = await sendWeddingInvitation(guest, weddingData)
      results.push({ guest: guest.email, ...result })
      
      // Add a small delay between emails to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000))
    } catch (error) {
      results.push({ guest: guest.email, success: false, error })
    }
  }
  
  return results
}

export const sendGuestToken = async (guestData, weddingData, token) => {
  try {
    console.log('Sending guest token via Supabase Edge Function to:', guestData.email)

    // Add token to guest data for the email template
    const guestDataWithToken = { ...guestData, token }

    const { data, error } = await supabase.functions.invoke('send-wedding-email', {
      body: {
        guestData: guestDataWithToken,
        weddingData,
        type: 'token'
      }
    })

    if (error) {
      console.error('Edge Function error:', error)
      throw error
    }

    console.log('Token email sent successfully via Edge Function:', data)
    return { success: true, response: data }
  } catch (error) {
    console.error('Token email sending failed:', error)
    return { success: false, error }
  }
}