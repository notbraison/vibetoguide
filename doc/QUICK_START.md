# Quick Start: Vibe to Guide Admin

Get up and running in 3 steps.

## Step 1: Enable an Event

1. Open **http://localhost:3000/admin**
2. Go to **Events** tab
3. Scroll down and **check "Event is Active"**
4. Click **Save Changes**

Done! The checkout form is now visible.

## Step 2: Test a Payment

1. Open **http://localhost:3000** in a new tab
2. Fill in the form:
   - Name: `John Doe`
   - Phone: `0717156825`
3. Click **Pay with M-Pesa**
4. You'll see a 60-second countdown

## Step 3: Simulate Payment Completion

1. Go back to **Admin → Test Payments** tab
2. Click the pending payment (it will highlight)
3. Click **Complete Payment**

**That's it!** You'll see:
- ✓ Success page with ticket details
- 📧 Email confirmation in Admin → Emails tab
- 📄 PDF download link

---

## Test Failure Flow

1. Repeat Steps 2 & 3 above
2. But instead, click **Fail Payment**
3. Enter error: `Insufficient funds`
4. User sees error page with **Try Again** button

---

## Where Everything Is

| What | Where |
|------|-------|
| Main checkout | http://localhost:3000 |
| Admin dashboard | http://localhost:3000/admin |
| Create/manage events | Admin → Events |
| Complete/fail payments | Admin → Test Payments |
| View emails | Admin → Emails |
| Event config file | `/lib/event-config.ts` |
| API routes | `/app/api/*` |

---

## Common Tasks

### Change ticket price
**Admin → Events** → Scroll to "Pricing" → Update "Early Bird Price" or "Regular Price" → Save

### Disable event (hide checkout)
**Admin → Events** → Uncheck "Event is Active" → Save

### View sent email
**Admin → Emails** → Click any email in the list → Preview renders

### Download email as HTML
**Admin → Emails** → Select email → Click **Download HTML**

### Clear all test data
**Admin → Test Payments** → Click **Clear All Test Payments**
**Admin → Emails** → Click **Clear All**

---

## Testing M-Pesa Callback (Advanced)

To test the production M-Pesa callback:

1. Set `MPESA_CALLBACK_URL` in env to your localhost tunnel URL
   ```
   MPESA_CALLBACK_URL=https://your-tunnel.ngrok.io/api/mpesa-callback
   ```

2. Use ngrok or similar to expose localhost:
   ```bash
   ngrok http 3000
   ```

3. Payment will call your callback when completed

For now, use the admin Test Payments interface to simulate.

---

## Environment Variables

Optional - only needed for real M-Pesa/Emails:

```bash
# .env.local
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=your_till_number
MPESA_CALLBACK_URL=https://yourdomain.com/api/mpesa-callback
MPESA_ENV=sandbox

RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=noreply@vibetoguide.com
```

Without these, everything still works with test/simulation mode.

---

## What's in the Code?

```
/lib
  ├── event-config.ts          Event details (hardcoded, update via admin)
  ├── admin-events.ts          In-memory event storage
  ├── test-payments.ts         In-memory payment tracking
  ├── test-emails.ts           In-memory email logging
  ├── daraja.ts                M-Pesa API integration
  ├── resend.ts                Email sending service
  ├── pricing.ts               Pricing logic
  └── phone-utils.ts           Phone number formatting

/app/api/admin
  ├── event/route.ts           Get/update event data
  ├── test-payment/route.ts    Manage test payments
  └── test-email/route.ts      View test emails

/app/api
  ├── stk-push/route.ts        Initiate payment (logs to test system)
  ├── check-status/route.ts    Poll payment status
  ├── mpesa-callback/route.ts  Webhook from M-Pesa
  └── send-ticket/route.ts     Send confirmation email (logs to test system)

/components/admin
  ├── EventManager.tsx         Event creation/editing
  ├── PaymentTester.tsx        Simulate M-Pesa responses
  └── EmailViewer.tsx          View sent emails

/app
  ├── page.tsx                 Main checkout page
  ├── success/page.tsx         Success confirmation
  └── admin/page.tsx           Admin dashboard
```

---

## Typical Workflow

**Day 1: Setup**
- Update event details in Admin
- Check "Event is Active"

**Day 2-N: Pre-Launch Testing**
- Fill checkout form
- Complete/fail payments in admin
- Preview emails
- Check PDF generation
- Test on mobile (viewport tools)

**Launch Day**
- Configure real M-Pesa credentials
- Set up Resend API
- Point `MPESA_CALLBACK_URL` to production
- Deploy to Vercel
- Admin dashboard still available for monitoring

---

Need help? See **ADMIN_GUIDE.md** for detailed documentation.

Good vibes, good guide!
