# Vibe to Guide Admin Dashboard

Complete guide to managing events, testing payments, and monitoring emails.

## Accessing the Admin Dashboard

Open your browser and go to:
```
http://localhost:3000/admin
```

The admin dashboard provides three main sections: **Events**, **Test Payments**, and **Emails**.

---

## Events Tab

Manage all event information and control whether the checkout is visible to users.

### Event Information
- **Event Name**: Name of the event (e.g., "Vibe to Guide - Nairobi Edition")
- **Event Date**: Date in readable format (e.g., "Saturday, 27th June 2025")
- **Event Time**: Start time (e.g., "7:00 AM")
- **Meetup Point**: Where participants gather (e.g., "Archives CBD, Nairobi")
- **Destination**: Final location (e.g., "Ngong Hills, Kajiado County")
- **Contact Phone**: Support phone number

### Pricing
- **Early Bird Price**: Discounted price for early registrations (in KES)
- **Early Bird Cutoff**: Date when early bird pricing ends (YYYY-MM-DD format)
- **Regular Price**: Standard ticket price (in KES)
- **Till Number**: M-Pesa till/business number for payments

### Event Status
- **Event is Active** checkbox: 
  - ✓ Checked = Checkout form visible to users
  - ☐ Unchecked = "No Event" page shown instead

### Actions
- **Save Changes**: Update event details
- **Reset to Defaults**: Restore original event configuration

**Example Workflow:**
1. Create a new event by updating all fields
2. Set pricing (Early bird: KES 1500, Regular: KES 2000)
3. Check "Event is Active" to enable registrations
4. Users will now see the checkout form at `http://localhost:3000`

---

## Test Payments Tab

Simulate M-Pesa payment flows without actually processing real payments. This is essential for testing the complete checkout → confirmation → email cycle.

### How It Works

1. **User fills checkout form** on the main page
2. **Form submission triggers STK push** via `/api/stk-push`
3. **Payment is recorded** in the test system automatically
4. **Admin simulates payment response** using this interface

### Testing Workflow

#### Step 1: Create a Test Payment
Go to the main checkout page (`http://localhost:3000`):
1. Ensure event is active in the admin Events tab
2. Fill in name (e.g., "John Doe")
3. Fill in M-Pesa number (e.g., "0717156825")
4. Click "Pay with M-Pesa"
5. A pending payment will appear in the Test Payments tab

#### Step 2: Simulate Payment Success
1. Go to **Admin** → **Test Payments** tab
2. A pending payment will be listed showing:
   - Customer name
   - Phone number
   - Amount (KES)
   - Status: "pending"
3. Click the payment to select it
4. A transaction ID will be auto-generated (e.g., `TXN-1780225123456`)
5. Click **"Complete Payment"**
6. The payment status updates to "completed"
7. **User sees success page** with ticket PDF and details
8. **Ticket email is sent** (visible in Emails tab)

#### Step 3: Simulate Payment Failure (Optional)
1. Select a pending payment
2. Enter an error message (e.g., "Insufficient funds", "User declined")
3. Click **"Fail Payment"**
4. The payment status updates to "failed"
5. **User sees error page** with retry button

### Available Actions

- **Complete Payment**: Mark as successful, triggers email & PDF download
- **Fail Payment**: Mark as failed with custom error message
- **Clear All Test Payments**: Remove all test payment history

### Tips
- Auto-refresh: The payment list updates every 2 seconds
- Transaction IDs: Use format `TXN-XXXXXXXXX` for consistency
- Multiple payments: Test multiple scenarios (success, failure, retries)
- Check Emails tab to verify each completed payment triggered email

---

## Emails Tab

View and inspect all ticket confirmation emails sent to customers.

### Email List (Left Panel)
Shows all sent emails with:
- **Subject**: Email subject line
- **Recipient**: Email address
- **Status**: "sent" or "failed"
- **Timestamp**: When it was sent

### Email Preview (Right Panel)
Click any email to view:
- **From**: Sender email
- **To**: Recipient email
- **Subject**: Full subject line
- **HTML Preview**: Actual email rendering in an iframe
- **Download HTML**: Save email as HTML file for sharing/testing

### Testing Email Flow

1. **Complete a test payment** in the Payment Tester tab
2. **Email automatically sent** via Resend API
3. **View in Emails tab** → latest email at bottom
4. **Preview the HTML** to check:
   - Correct customer name
   - Correct ticket type
   - Correct amount (KES format)
   - Event details (date, time, location)
   - Transaction ID
5. **Download HTML** if you want to test email rendering in other tools

### Available Actions
- **View HTML**: Click any email to preview the full HTML
- **Download HTML**: Save email as `.html` file
- **Clear All**: Delete all test email history

### Email Template Features
The ticket email includes:
- Branded header with event name
- Ticket holder name
- Ticket type and price
- Event details (date, time, meetup point)
- Transaction ID
- CTA button to view ticket
- Footer with support info

---

## Complete Testing Workflow

Here's a step-by-step guide to test the entire system:

### Setup (One Time)
1. Go to **Admin** → **Events**
2. Fill in your event details
3. Set pricing
4. **Check "Event is Active"**
5. Click "Save Changes"

### Test Payment Flow
1. Open new tab → `http://localhost:3000`
2. Fill checkout form:
   - Name: "Test User"
   - Phone: "0717156825"
3. Click "Pay with M-Pesa"
4. See countdown timer (60 seconds)

### Complete Payment (Simulate M-Pesa)
1. Go back to **Admin** → **Test Payments**
2. Click the pending payment (will highlight)
3. Transaction ID auto-filled
4. Click "Complete Payment"

### Verify Success
1. Main page shows success ticket with:
   - Checkmark animation
   - Customer name
   - Ticket details
   - PDF download button
   - Share options
2. Go to **Admin** → **Emails**
3. See new email with:
   - Customer name
   - Ticket type
   - Amount
   - Transaction ID
   - Event details

### Test Payment Failure
1. Go back to checkout form
2. Fill another payment
3. In admin, select the new pending payment
4. Enter error: "Insufficient funds"
5. Click "Fail Payment"
6. Main page shows error with retry button

---

## Environment Variables

To enable real M-Pesa and email:

```env
# M-Pesa Daraja API (for production)
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=your_shortcode
MPESA_CALLBACK_URL=https://yourdomain.com/api/mpesa-callback
MPESA_ENV=sandbox  # Change to "production" for live

# Email (Resend)
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

Leave these empty for testing with the admin dashboard simulation.

---

## Troubleshooting

### Pending payment not appearing?
- Check that the checkout form was actually submitted
- Look for errors in browser console
- Try refreshing the Test Payments tab

### Email not sending?
- Check that "Event is Active" is enabled
- Verify payment was marked as completed (not failed)
- Check Emails tab for the sent email
- If missing, check browser console for errors

### Changes not saving?
- Click "Save Changes" button
- Check for validation errors in red boxes
- Verify all required fields are filled

### Payment stuck on countdown?
- Manually complete or fail it in admin
- Or wait 60 seconds for automatic timeout
- Use "Try Again" button to restart

---

## API Endpoints (Advanced)

For custom integrations:

```bash
# Get current event
GET /api/admin/event

# Update event
POST /api/admin/event
Body: { eventName, eventDate, eventTime, ... }

# Get all test payments
GET /api/admin/test-payment

# Complete a test payment
POST /api/admin/test-payment
Body: {
  action: "complete",
  checkoutRequestId: "...",
  transactionId: "..."
}

# Fail a test payment
POST /api/admin/test-payment
Body: {
  action: "fail",
  checkoutRequestId: "...",
  errorMessage: "..."
}

# Get all test emails
GET /api/admin/test-email

# Get latest test email
GET /api/admin/test-email?latest=true
```

---

## Next Steps

### For Local Testing
- Use the admin dashboard to create events
- Simulate payments using the Test Payments tab
- Monitor emails in the Emails tab

### For Production
1. Set up real M-Pesa credentials
2. Configure Resend API key
3. Set `MPESA_CALLBACK_URL` to your production domain
4. Change `MPESA_ENV=production`
5. Deploy to Vercel
6. Admin dashboard still works for monitoring

### For Scaling
- Replace in-memory storage with a database
- Add authentication to admin panel
- Add analytics and reporting
- Add bulk import/export features
- Add customer management

---

Good vibes, good guide. Happy testing!
