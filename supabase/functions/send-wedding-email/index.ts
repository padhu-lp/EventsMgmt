import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { Resend } from "npm:resend@4.0.0"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { guestData, weddingData, type } = await req.json()

    // Initialize Resend with API key from environment
    const resend = new Resend(Deno.env.get('RESEND_API_KEY'))

    let emailHtml = ''
    let subject = ''

    if (type === 'invitation') {
      subject = `Wedding Invitation: ${weddingData.bride_name} & ${weddingData.groom_name}`
      emailHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Wedding Invitation</title>
            <style>
              body {
                font-family: Georgia, serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f9f9f9;
              }
              .invitation-card {
                background: linear-gradient(135deg, #fff8e7 0%, #fef4e8 100%);
                border: 2px solid rgb(205,142,51);
                border-radius: 15px;
                padding: 40px;
                text-align: center;
                box-shadow: 0 10px 30px rgba(0,0,0,0.1);
              }
              .header {
                font-size: 28px;
                color: rgb(205,142,51);
                margin-bottom: 30px;
                font-weight: bold;
              }
              .names {
                font-size: 36px;
                color: rgb(171,45,45);
                margin: 20px 0;
                font-style: italic;
              }
              .date-time {
                font-size: 20px;
                color: #666;
                margin: 20px 0;
              }
              .venue {
                font-size: 18px;
                color: #555;
                margin: 25px 0;
                line-height: 1.4;
              }
              .description {
                font-size: 16px;
                color: #666;
                margin: 25px 0;
                font-style: italic;
              }
              .login-section {
                background-color: rgba(255,255,255,0.7);
                padding: 20px;
                border-radius: 10px;
                margin: 30px 0;
              }
              .login-code {
                font-size: 24px;
                font-weight: bold;
                color: rgb(205,142,51);
                background-color: #fff;
                padding: 10px 20px;
                border-radius: 5px;
                display: inline-block;
                margin: 10px 0;
                border: 2px dashed rgb(205,142,51);
              }
              .button {
                display: inline-block;
                background-color: rgb(205,142,51);
                color: white;
                padding: 12px 30px;
                text-decoration: none;
                border-radius: 25px;
                font-weight: bold;
                margin: 15px 10px;
                transition: background-color 0.3s;
              }
              .footer {
                margin-top: 30px;
                font-size: 14px;
                color: #888;
              }
              .guest-info {
                background-color: rgba(255,255,255,0.5);
                padding: 15px;
                border-radius: 8px;
                margin: 20px 0;
              }
            </style>
          </head>
          <body>
            <div class="invitation-card">
              <div class="header">
                ${weddingData.invitation_heading || "You're Invited to Our Wedding!"}
              </div>
              
              <div class="names">
                ${weddingData.bride_name} & ${weddingData.groom_name}
              </div>
              
              <div class="date-time">
                📅 ${new Date(weddingData.wedding_date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
                <br>
                🕐 ${new Date(weddingData.wedding_date).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
              
              <div class="venue">
                📍 <strong>${weddingData.venue_name}</strong>
                <br>
                ${weddingData.venue_address}
              </div>
              
              ${weddingData.description ? `
                <div class="description">
                  ${weddingData.description}
                </div>
              ` : ''}
              
              <div class="guest-info">
                <strong>Guest:</strong> ${guestData.first_name} ${guestData.last_name}
                ${guestData.plus_one_name ? `<br><strong>Plus One:</strong> ${guestData.plus_one_name}` : ''}
                ${guestData.dietary_restrictions ? `<br><strong>Dietary Restrictions:</strong> ${guestData.dietary_restrictions}` : ''}
              </div>
              
              <div class="login-section">
                <h3>RSVP & Wedding Details</h3>
                <p>Use this invitation code to access your personal wedding portal:</p>
                <div class="login-code">${weddingData.invitation_code}</div>
                
                <div>
                  <a href="${Deno.env.get('WEDDING_APP_URL') || 'http://localhost:5173'}/guest/login" class="button">
                    👤 Guest Login
                  </a>
                  <a href="${Deno.env.get('WEDDING_APP_URL') || 'http://localhost:5173'}/wedding/${weddingData.id}" class="button">
                    💒 Wedding Website
                  </a>
                </div>
              </div>
              
              <div class="footer">
                We can't wait to celebrate with you! ❤️
                <br>
                Please RSVP by clicking the Guest Login button above.
              </div>
            </div>
          </body>
        </html>
      `
    } else if (type === 'token') {
      subject = `Wedding Access Token: ${weddingData.bride_name} & ${weddingData.groom_name}`
      emailHtml = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Guest Access Token</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f9f9f9;
              }
              .token-card {
                background: white;
                border: 1px solid #ddd;
                border-radius: 10px;
                padding: 30px;
                text-align: center;
                box-shadow: 0 5px 15px rgba(0,0,0,0.1);
              }
              .token {
                font-size: 24px;
                font-weight: bold;
                color: rgb(205,142,51);
                background-color: #f9f9f9;
                padding: 15px;
                border-radius: 5px;
                margin: 20px 0;
                border: 2px dashed rgb(205,142,51);
              }
              .button {
                display: inline-block;
                background-color: rgb(205,142,51);
                color: white;
                padding: 12px 30px;
                text-decoration: none;
                border-radius: 25px;
                font-weight: bold;
                margin: 15px 0;
              }
            </style>
          </head>
          <body>
            <div class="token-card">
              <h2>Wedding Guest Access</h2>
              <p>Hello ${guestData.first_name} ${guestData.last_name},</p>
              <p>Here's your access token for ${weddingData.bride_name} & ${weddingData.groom_name}'s wedding:</p>
              
              <div class="token">${guestData.token}</div>
              
              <p>Use this token to access the wedding portal:</p>
              <a href="${Deno.env.get('WEDDING_APP_URL') || 'http://localhost:5173'}/guest/login" class="button">Access Wedding Portal</a>
              
              <p>Wedding Date: ${new Date(weddingData.wedding_date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}</p>
            </div>
          </body>
        </html>
      `
    }

    const emailData = {
      from: 'WeddingsPro <onboarding@resend.dev>',
      to: [guestData.email],
      subject: subject,
      html: emailHtml,
    }

    console.log('Sending email via Edge Function to:', guestData.email)

    const response = await resend.emails.send(emailData)

    console.log('Email sent successfully:', response)

    return new Response(
      JSON.stringify({ success: true, response }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Email sending failed:', error)
    
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})