# EmailJS Setup Guide for WeddingPro

## Step 1: Update Environment Variables

In your `.env.local` file, replace the placeholder values with your actual EmailJS credentials:

```env
VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
VITE_EMAILJS_TEMPLATE_ID=template_xxxxxxx  
VITE_EMAILJS_PUBLIC_KEY=xxxxxxxxxxxxxxx
```

## Step 2: Create EmailJS Template

In your EmailJS dashboard, create a new email template with these variables:

### Template Variables:
- `{{to_name}}` - Guest's full name
- `{{to_mail}}` - Guest's email address (use this in the "To Email" field)
- `{{to_email}}` - Guest's email address (alternative name)
- `{{bride_name}}` - Bride's name
- `{{groom_name}}` - Groom's name
- `{{wedding_title}}` - Wedding title
- `{{wedding_date}}` - Formatted wedding date
- `{{wedding_time}}` - Wedding time
- `{{venue_name}}` - Venue name
- `{{venue_address}}` - Venue address
- `{{invitation_code}}` - Invitation code for guests
- `{{invitation_heading}}` - Custom invitation heading
- `{{guest_login_link}}` - Link to guest login page
- `{{wedding_website_link}}` - Link to wedding website
- `{{description}}` - Wedding description
- `{{plus_one_name}}` - Plus one name (if any)
- `{{dietary_restrictions}}` - Dietary restrictions (if any)

### Sample Email Template HTML:

```html
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #d63384, #e83e8c); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8f9fa; padding: 30px; }
        .invitation-code { background: #6f42c1; color: white; padding: 10px; border-radius: 5px; font-family: monospace; font-weight: bold; text-align: center; margin: 20px 0; }
        .button { background: #d63384; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; }
        .footer { background: #e9ecef; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; font-size: 14px; color: #6c757d; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{{invitation_heading}}</h1>
            <h2>{{bride_name}} & {{groom_name}}</h2>
        </div>
        
        <div class="content">
            <p>Dear {{to_name}},</p>
            
            <p>You're cordially invited to celebrate the wedding of <strong>{{bride_name}}</strong> and <strong>{{groom_name}}</strong>!</p>
            
            <h3>Wedding Details:</h3>
            <ul>
                <li><strong>Date:</strong> {{wedding_date}}</li>
                <li><strong>Time:</strong> {{wedding_time}}</li>
                <li><strong>Venue:</strong> {{venue_name}}</li>
                <li><strong>Address:</strong> {{venue_address}}</li>
            </ul>
            
            {{#if description}}
            <p><em>{{description}}</em></p>
            {{/if}}
            
            <div class="invitation-code">
                <strong>Your Invitation Code: {{invitation_code}}</strong>
            </div>
            
            <p>Please RSVP and manage your attendance using our wedding website:</p>
            
            <div style="text-align: center;">
                <a href="{{wedding_website_link}}" class="button">Visit Wedding Website</a>
            </div>
            
            <p>You can also access the guest portal directly at:</p>
            <p><a href="{{guest_login_link}}">{{guest_login_link}}</a></p>
            
            {{#if plus_one_name}}
            <p><strong>Plus One:</strong> {{plus_one_name}}</p>
            {{/if}}
            
            {{#if dietary_restrictions}}
            <p><strong>Dietary Restrictions Noted:</strong> {{dietary_restrictions}}</p>
            {{/if}}
            
            <p>We can't wait to celebrate this special day with you!</p>
        </div>
        
        <div class="footer">
            <p>With love,<br/>{{bride_name}} & {{groom_name}}</p>
            <p><em>Sent via WeddingPro</em></p>
        </div>
    </div>
</body>
</html>
```

### Simple Text Template (Alternative):

```
Subject: You're Invited to {{bride_name}} & {{groom_name}}'s Wedding!

Dear {{to_name}},

{{invitation_heading}}

You're cordially invited to the wedding of {{bride_name}} and {{groom_name}}!

Wedding Details:
📅 Date: {{wedding_date}}
🕐 Time: {{wedding_time}}
📍 Venue: {{venue_name}}
📍 Address: {{venue_address}}

{{description}}

🎫 Your Invitation Code: {{invitation_code}}

Please RSVP using our wedding website:
🌐 {{wedding_website_link}}

Or access the guest portal:
🔗 {{guest_login_link}}

{{#if plus_one_name}}
Plus One: {{plus_one_name}}
{{/if}}

{{#if dietary_restrictions}}
Dietary Restrictions Noted: {{dietary_restrictions}}
{{/if}}

We can't wait to celebrate with you!

With love,
{{bride_name}} & {{groom_name}}

---
Sent via WeddingPro
```

## Step 3: Test Configuration

1. Update your `.env.local` file with real credentials
2. Restart the development server: `npm run dev`
3. Add a test guest with your email address
4. Check your inbox for the invitation email

## Step 4: Troubleshooting

If emails aren't sending:

1. **Check browser console** for error messages
2. **Verify credentials** in EmailJS dashboard
3. **Check EmailJS quota** (free tier: 200 emails/month)
4. **Verify template variables** match exactly
5. **Check spam folder** for received emails

## Step 5: Production Considerations

- **Rate limiting**: Current implementation adds 1-second delay between bulk emails
- **Error handling**: Failed emails are logged but don't stop the process
- **Monitoring**: Check EmailJS dashboard for delivery statistics
- **Backup**: Consider having a backup email service configured