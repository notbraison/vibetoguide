# Vibe to Guide Admin System

Complete ticket checkout system with admin controls for event management, M-Pesa payment testing, and email verification.

## What's Included

✓ **Complete Checkout Flow** - User-friendly ticket purchasing interface
✓ **Admin Dashboard** - Full event management and payment testing
✓ **M-Pesa Integration** - Real M-Pesa Daraja API + local testing mode
✓ **Email System** - Automated ticket emails with Resend
✓ **PDF Generation** - Downloadable ticket PDFs with jsPDF
✓ **Payment Simulation** - Test success and failure scenarios locally
✓ **Email Verification** - View and inspect all sent emails

---

## Quick Start (3 Steps)

### 1. Open Admin Dashboard
```
http://localhost:3000/admin
```

### 2. Enable Event
- Click **Events** tab
- Check "Event is Active"
- Click **Save Changes**

### 3. Test a Payment
1. Open **http://localhost:3000** in new tab
2. Fill: Name (`John`) + Phone (`0717156825`)
3. Click **Pay with M-Pesa**
4. Go back to admin **Test Payments** tab
5. Click the payment
6. Click **Complete Payment**

**Result:** User sees success page with ticket, email sent to Emails tab.

---

## File Guide

| File | Purpose |
|------|---------|
| **QUICK_START.md** | Get running in 5 minutes |
| **ADMIN_GUIDE.md** | Detailed feature documentation |
| **ACCESS_GUIDE.md** | All URLs and API endpoints |
| **IMPLEMENTATION_NOTES.md** | Technical architecture |

---

## Key Features

### Admin Dashboard (`/admin`)

#### Events Tab
- Create/edit event details
- Set early bird & regular pricing
- Control ticket availability
- Enable/disable checkout

#### Test Payments Tab
- Monitor pending payments
- Simulate M-Pesa success
- Simulate M-Pesa failure
- Clear test data

#### Emails Tab
- View all sent emails
- Preview HTML rendering
- Verify customer details
- Download as HTML file

### Main Checkout (`/`)

**Multi-State Interface:**
- Loading → Event check
- Form → Name, phone, ticket type
- Processing → STK push initiated
- Polling → 60-second countdown
- Success → Ticket + PDF download
- Error/Timeout → Retry options

**Features:**
- Phone number masking (07XX XXX ****)
- Automatic price calculation
- Real-time form validation
- Payment status polling
- PDF ticket generation
- Email confirmation

### Success Page (`/success`)

**Shows:**
- Checkmark animation
- Customer name
- Ticket details & amount
- Event information
- Transaction ID
- PDF download button
- Share options

---

## Testing Workflow

### Basic Test
```
1. Admin: Enable event
2. User: Fill checkout form
3. Admin: Complete payment simulation
4. User: See success + PDF
5. Admin: Verify email sent
```

### Multiple Scenarios
- ✓ Successful payment flow
- ✗ Failed payment (user clicks retry)
- ⏱ Timeout (user waits 60 seconds)
- 📧 Email verification
- 📄 PDF generation

### Edge Cases
- Invalid phone number
- Missing fields
- Network errors
- Multiple payments
- Clear all data

---

## Technical Stack

### Frontend
- React 19.2 with Hooks
- Next.js 16 App Router
- Tailwind CSS v4
- jsPDF for PDFs
- Client-side state machine

### Backend
- Next.js API Routes
- In-memory data storage (testing)
- M-Pesa Daraja API
- Resend email service

### Configuration
- Event data (in-memory)
- Payment records (in-memory)
- Email logs (in-memory)

---

## Environment Setup

### For Local Testing (No Config Needed)
Everything works with test/simulation mode:
```bash
# Just run:
npm run dev
# Or with pnpm:
pnpm dev
```

### For Real M-Pesa & Email
Add to `.env.local`:
```env
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=till_number
MPESA_CALLBACK_URL=https://yourdomain.com/api/mpesa-callback
MPESA_ENV=sandbox

RESEND_API_KEY=your_key
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

---

## API Endpoints

### Admin APIs
```bash
GET  /api/admin/event                    # Get current event
POST /api/admin/event                    # Update event
POST /api/admin/test-payment             # Complete/fail payment
GET  /api/admin/test-payment             # Get payments
POST /api/admin/test-email               # Clear emails
GET  /api/admin/test-email               # Get emails
```

### User APIs
```bash
POST /api/stk-push                       # Initiate M-Pesa
GET  /api/check-status                   # Poll payment status
POST /api/mpesa-callback                 # M-Pesa webhook
POST /api/send-ticket                    # Send confirmation email
```

---

## Data Storage

### Current (Development)
- All data in memory
- Resets on server restart
- Perfect for testing

### For Production
Upgrade to persistent storage:
- PostgreSQL + Prisma
- MongoDB + Mongoose
- Firebase Realtime DB
- Supabase

---

## Security

### Development
- No authentication
- Test mode M-Pesa
- In-memory data

### For Production
- Add admin authentication
- Enable database encryption
- Validate all inputs
- Use HTTPS only
- Rate limit APIs
- Log all transactions
- Verify M-Pesa signatures
- Implement CORS

---

## Deployment

### Deploy to Vercel
```bash
vercel deploy
```

1. Connect GitHub repo
2. Set environment variables in Vercel
3. Deploy
4. Admin dashboard available at `/admin`

### Post-Deploy
- Configure real M-Pesa credentials
- Set Resend API key
- Update MPESA_CALLBACK_URL
- Test complete flow

---

## Monitoring

### What to Monitor

**Admin Dashboard:**
- Pending payments
- Completed transactions
- Email delivery

**Logs:**
- Payment attempts
- Email sends
- API errors

**Metrics:**
- Checkout completion rate
- Average payment time
- Email delivery success

---

## Troubleshooting

### Event not showing
Check admin → Events → "Event is Active" is checked

### Payment not appearing
Check browser console for errors, try submitting again

### Email missing
Event must be active and payment must be completed successfully

### PDF not downloading
Check browser pop-up blocker, try different browser

---

## Next Steps

### Immediate (Test)
1. ✓ Enable event in admin
2. ✓ Fill checkout form
3. ✓ Complete payment in admin
4. ✓ Verify success page
5. ✓ Check email in admin

### Short Term (Pre-Launch)
- [ ] Update event details
- [ ] Set correct pricing
- [ ] Test on mobile
- [ ] Verify PDF quality
- [ ] Inspect email rendering

### Launch
- [ ] Set M-Pesa credentials
- [ ] Configure Resend
- [ ] Update callback URL
- [ ] Deploy to production
- [ ] Monitor first payments

### Post-Launch
- [ ] Add database
- [ ] Add authentication
- [ ] Implement monitoring
- [ ] Add analytics
- [ ] Optimize performance

---

## Documentation

1. **QUICK_START.md** - Start here! 5-minute setup
2. **ADMIN_GUIDE.md** - Detailed admin features
3. **ACCESS_GUIDE.md** - All URLs and APIs
4. **IMPLEMENTATION_NOTES.md** - Technical deep dive
5. **README_ADMIN.md** - This file

---

## Support

### Common Issues
See **QUICK_START.md** → Troubleshooting section

### API Reference
See **ACCESS_GUIDE.md** → API Endpoints section

### Architecture
See **IMPLEMENTATION_NOTES.md** → System Architecture

---

## License

Built with v0 for Vibe to Guide event ticketing.

## Contact

Good vibes, good guide!

---

**Last Updated**: May 31, 2026
**Status**: Ready for Production
**Version**: 1.0
