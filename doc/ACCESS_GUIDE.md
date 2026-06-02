# Vibe to Guide - Access Guide

All URLs and endpoints for testing the complete system.

## Quick Links

| Feature | URL | Purpose |
|---------|-----|---------|
| **Main Checkout** | `http://localhost:3000` | Where users buy tickets |
| **Admin Dashboard** | `http://localhost:3000/admin` | Manage events & test payments |
| **Success Page** | `http://localhost:3000/success` | After successful payment |

---

## Admin Dashboard

Access at: **http://localhost:3000/admin**

### Events Tab
Create and manage events:
- Event name, date, time
- Meetup point and destination
- Early bird & regular pricing
- Cutoff dates
- Toggle event active/inactive

**Quick Actions:**
- Save Changes: Updates event for all users
- Reset to Defaults: Restore original config

### Test Payments Tab
Simulate M-Pesa payments:
- View all pending payments
- Select payment to respond to
- Complete payment (success scenario)
- Fail payment (error scenario)

**How to Use:**
1. User fills checkout form on main page
2. Payment appears in this tab
3. Click payment to select
4. Choose success or failure
5. User's checkout page updates accordingly

### Emails Tab
View and verify sent emails:
- List of all emails sent
- Click to preview HTML
- Download email as HTML file
- Inspect ticket details in email

**What to Look For:**
- Customer name matches
- Correct ticket type
- Correct amount (KES format)
- Event details present
- Transaction ID visible

---

## API Endpoints (For Testing)

### Get Current Event
```bash
curl http://localhost:3000/api/admin/event
```

Returns:
```json
{
  "eventName": "Vibe to Guide - Nairobi Edition",
  "eventDate": "Saturday, 27th June 2025",
  "eventTime": "7:00 AM",
  "meetupPoint": "Archives CBD, Nairobi",
  "isEventActive": true,
  "earlyBirdPrice": 1500,
  "earlyBirdCutoff": "2025-06-15",
  "regularPrice": 1500,
  "currency": "KES"
}
```

### Enable Event
```bash
curl -X POST http://localhost:3000/api/admin/event \
  -H "Content-Type: application/json" \
  -d '{"isEventActive": true}'
```

### Update Event Details
```bash
curl -X POST http://localhost:3000/api/admin/event \
  -H "Content-Type: application/json" \
  -d '{
    "eventName": "New Event Name",
    "eventDate": "New Date",
    "eventTime": "New Time",
    "regularPrice": 2000,
    "earlyBirdPrice": 1500
  }'
```

### Get All Test Payments
```bash
curl http://localhost:3000/api/admin/test-payment
```

### Complete a Payment
```bash
curl -X POST http://localhost:3000/api/admin/test-payment \
  -H "Content-Type: application/json" \
  -d '{
    "action": "complete",
    "checkoutRequestId": "CHECKOUT_REQUEST_ID",
    "transactionId": "TXN-123456789"
  }'
```

### Fail a Payment
```bash
curl -X POST http://localhost:3000/api/admin/test-payment \
  -H "Content-Type: application/json" \
  -d '{
    "action": "fail",
    "checkoutRequestId": "CHECKOUT_REQUEST_ID",
    "errorMessage": "Insufficient funds"
  }'
```

### Get All Test Emails
```bash
curl http://localhost:3000/api/admin/test-email
```

### Get Latest Test Email
```bash
curl http://localhost:3000/api/admin/test-email?latest=true
```

---

## Complete Testing Workflow

### Step 1: Enable Event (Admin)
```bash
curl -X POST http://localhost:3000/api/admin/event \
  -H "Content-Type: application/json" \
  -d '{"isEventActive": true}'
```

### Step 2: Go to Checkout
Open browser: **http://localhost:3000**

### Step 3: Fill Form
- Name: `John Doe`
- Phone: `0717156825`

### Step 4: Click "Pay with M-Pesa"
You'll see a 60-second countdown timer.

### Step 5: Go to Admin
Open new tab: **http://localhost:3000/admin**
Go to **Test Payments** tab

### Step 6: Complete Payment
1. Click the pending payment (from step 4)
2. Transaction ID auto-fills
3. Click **Complete Payment**

### Step 7: Verify Success
Main page (from step 2):
- Shows ticket confirmation
- Displays customer details
- PDF download button available

### Step 8: Check Email
Admin → **Emails** tab:
- New email appears
- Click to view HTML
- Verify all details correct

### Step 9: Test Failure (Optional)
Repeat steps 2-5, but in admin click **Fail Payment** with error message.

---

## Page States & What to See

### Main Checkout States

**Loading**
```
(Spinner icon)
Loading event...
```

**No Event**
```
No upcoming events right now
(Social media links)
```

**Checkout Form** (Event Active)
```
Vibe to Guide
Regular
KES 1,500

[Name field]
[Phone field]
[Pay Button - disabled until filled]
```

**Processing**
```
(Same form, disabled)
📱 Check your phone for the M-Pesa prompt
```

**Polling**
```
Waiting for payment confirmation...
(60 second countdown)
⏱ 45 seconds remaining
[Retry button]
```

**Success**
```
✓ Payment Confirmed!
(Ticket details)
[Download PDF]
[Share Ticket]
```

**Error**
```
⚠️ Something went wrong
Error message displayed
[Try Again button]
```

**Timeout**
```
⏱ Payment timed out
We didn't receive confirmation within 60 seconds
[Try Again button]
```

---

## Environment Variables

For production use, set in `.env.local`:

```bash
# M-Pesa (Safaricom Daraja)
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=your_till_number
MPESA_CALLBACK_URL=https://yourdomain.com/api/mpesa-callback
MPESA_ENV=sandbox  # or 'production'

# Email (Resend)
RESEND_API_KEY=your_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

**Development:** Leave empty, uses test mode
**Production:** Fill in real credentials

---

## Debugging Tips

### Browser Console
View JavaScript errors and logs:
1. Open browser → Press F12
2. Go to Console tab
3. Look for `[v0]` prefixed logs (for debugging)
4. Check for red error messages

### Network Tab
See API calls:
1. Open browser → Press F12
2. Go to Network tab
3. Perform action (fill form, click button)
4. See requests to `/api/stk-push`, `/api/check-status`, etc.
5. Click each to see request/response bodies

### Admin Payment Details
Click a pending payment:
- Shows payment ID
- Shows customer name & phone
- Shows amount
- Shows exact timestamp

### Admin Email HTML
View email that was sent:
1. Go to Admin → Emails tab
2. Click any email
3. Preview shows exact HTML as customer receives
4. Download to inspect in email client

---

## Common Test Scenarios

### Scenario 1: Happy Path
1. Enable event
2. Fill form correctly
3. Complete payment successfully
4. See success page
5. Check email received

### Scenario 2: Payment Failure
1. Enable event
2. Fill form
3. Complete payment, then click Fail
4. See error message
5. Click Try Again
6. Repeat from step 2

### Scenario 3: Payment Timeout
1. Enable event
2. Fill form
3. Don't click Complete or Fail
4. Wait 60 seconds
5. See timeout message
6. Click Try Again

### Scenario 4: Invalid Phone
1. Enable event
2. Fill name
3. Enter invalid phone (e.g., "123")
4. Try to submit
5. See validation error

### Scenario 5: Multiple Payments
1. Enable event
2. Fill form 1, submit
3. Go to admin, complete
4. Fill form 2, submit
5. Go to admin, fail
6. Fill form 3, submit
7. Go to admin, complete
8. Check emails - should see 2 successful emails

---

## Performance Notes

### Local Testing
- All data in memory
- Fast operations
- No database latency
- Perfect for development

### Production Considerations
- Add database for persistence
- Implement Redis for caching
- Add message queue for emails
- Monitor API response times
- Set up error tracking (Sentry)
- Add analytics (PostHog)

---

## Support & Troubleshooting

### Issue: Page shows "No upcoming events"
**Check:** 
- Is event active? Go to admin → Events
- Check "Event is Active" checkbox
- Click Save Changes
- Reload main page

### Issue: Payment not appearing in admin
**Check:**
- Did form submit successfully? (No validation errors)
- Check browser console for errors
- Try filling form again

### Issue: Email missing from admin
**Check:**
- Was payment marked as completed?
- Did you wait after completing payment?
- Try refreshing Admin → Emails page
- Check browser console for errors

### Issue: Can't reach admin dashboard
**Check:**
- URL is correct: `http://localhost:3000/admin`
- Dev server is running (check terminal)
- Port 3000 is not blocked by firewall
- Try `curl http://localhost:3000/admin`

### Issue: PDF not downloading
**Check:**
- Browser dev console for errors
- Pop-ups not blocked
- jsPDF loaded (check Network tab)
- Try different browser

---

## Advanced Testing

### Testing with ngrok (Production Callback)
If you want to test M-Pesa callback on localhost:

1. Install ngrok: `brew install ngrok` (Mac) or download
2. Start ngrok: `ngrok http 3000`
3. Get URL: `https://xxxx-xx-xxx-xxx-xx.ngrok.io`
4. Set env: `MPESA_CALLBACK_URL=https://xxxx.ngrok.io/api/mpesa-callback`
5. Restart dev server
6. M-Pesa will now call your localhost callback

### Testing with Postman
Create collection for API testing:
1. GET `/api/admin/event`
2. POST `/api/admin/event` with body
3. POST `/api/stk-push` with payment data
4. POST `/api/admin/test-payment` to complete
5. GET `/api/admin/test-email` to view

---

**Last Updated**: May 31, 2026
**Status**: Complete & Ready for Testing
