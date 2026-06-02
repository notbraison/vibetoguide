# Vibe to Guide - Implementation Notes

Complete technical overview of the ticket checkout system with admin controls.

## System Architecture

The system consists of three main layers:

### 1. Frontend (User-Facing)
- **Checkout Page** (`/`): Main ticketing interface
- **Success Page** (`/success`): Ticket confirmation and PDF download
- **Multi-State UI**: Loading, Form, Processing, Polling, Success, Error, Timeout

### 2. Admin Dashboard (`/admin`)
- **Events Tab**: Create/manage events and control availability
- **Payment Tester Tab**: Simulate M-Pesa payment flows
- **Email Viewer Tab**: Inspect and verify sent emails

### 3. Backend APIs
- **Event Management**: `/api/admin/event`
- **Payment Testing**: `/api/admin/test-payment`
- **Email Logging**: `/api/admin/test-email`
- **STK Push**: `/api/stk-push` (M-Pesa initiation)
- **Status Check**: `/api/check-status` (M-Pesa polling)
- **M-Pesa Callback**: `/api/mpesa-callback` (Webhook handler)
- **Email Send**: `/api/send-ticket` (Ticket email dispatch)

## Data Flow

### Payment Flow
```
User fills form
    ↓
Submit checkout (/api/stk-push)
    ↓
Creates test payment in memory
    ↓
Returns checkoutRequestId
    ↓
UI polls /api/check-status
    ↓
Admin completes payment via /api/admin/test-payment
    ↓
Payment status updated
    ↓
Client sees success
    ↓
Email sent via /api/send-ticket
    ↓
Ticket data stored in sessionStorage
    ↓
User sees success page with PDF
```

### Email Flow
```
Payment completed
    ↓
/api/send-ticket called
    ↓
generateTicketHTML creates HTML
    ↓
addTestEmail stores in memory
    ↓
Resend API called (if configured)
    ↓
Email appears in Admin → Emails
```

## File Structure

```
lib/
├── admin-events.ts         In-memory event storage (getEventData, updateEventData)
├── test-payments.ts        Payment tracking (createTestPayment, completeTestPayment)
├── test-emails.ts          Email logging (addTestEmail, getAllTestEmails)
├── daraja.ts               M-Pesa API integration
├── resend.ts               Email service + generateTicketHTML
├── pricing.ts              Tier calculation (getActiveTier)
├── phone-utils.ts          Phone number formatting
└── event-config.ts         Default event configuration

app/api/
├── admin/
│   ├── event/route.ts      Event CRUD
│   ├── test-payment/route.ts  Payment simulation
│   └── test-email/route.ts    Email inspection
├── stk-push/route.ts       M-Pesa initiation
├── check-status/route.ts   Payment polling
├── mpesa-callback/route.ts Webhook receiver
└── send-ticket/route.ts    Email dispatch

app/
├── page.tsx                Main checkout (client-side state machine)
├── success/page.tsx        Confirmation + PDF
└── admin/page.tsx          Admin dashboard

components/
├── CheckoutForm.tsx        Payment form
├── StatusPoller.tsx        Payment status UI
├── SuccessTicket.tsx       Ticket display
├── NoEventCard.tsx         Inactive event page
├── admin/
│   ├── EventManager.tsx    Event controls
│   ├── PaymentTester.tsx   Payment simulation
│   └── EmailViewer.tsx     Email inspection
```

## Key Technologies

### Frontend
- **React 19.2**: UI rendering
- **Next.js 16**: Framework with App Router
- **Tailwind CSS v4**: Styling
- **jsPDF**: PDF generation

### Backend
- **Next.js API Routes**: Serverless functions
- **Resend**: Email delivery
- **In-Memory Storage**: Testing and local development

### Integration Points
- **M-Pesa Daraja API**: Payment processing
- **Resend Email API**: Transactional emails

## State Management

### Client (React State)
- **Page State**: Loading → No Event / Idle → Processing → Polling → Success/Error/Timeout
- **Form Data**: Name, phone, ticket type
- **Polling Data**: checkoutRequestId

### Server (In-Memory)
- **Event Data**: Event configuration (updated via admin API)
- **Test Payments**: Payment records with status
- **Test Emails**: Email send logs

## Testing Strategy

### 1. Unit Testing
Each component can be tested in isolation:
- Phone validation
- Price calculation
- Email HTML generation

### 2. Integration Testing
Full flow testing via admin interface:
- Enable event
- Fill form
- Simulate payment success
- Verify email sent
- Check PDF download

### 3. End-to-End Testing
With production credentials:
- Real M-Pesa STK push
- Webhook callback
- Resend email delivery
- Production domain

## Environment Configuration

### Development
```env
# All optional - uses test/simulation mode
# No credentials needed
```

### Staging
```env
MPESA_ENV=sandbox
MPESA_CONSUMER_KEY=sandbox_key
MPESA_CONSUMER_SECRET=sandbox_secret
RESEND_API_KEY=your_resend_key
```

### Production
```env
MPESA_ENV=production
MPESA_CONSUMER_KEY=production_key
MPESA_CONSUMER_SECRET=production_secret
MPESA_PASSKEY=production_passkey
MPESA_SHORTCODE=till_number
MPESA_CALLBACK_URL=https://yourdomain.com/api/mpesa-callback
RESEND_API_KEY=your_resend_key
RESEND_FROM_EMAIL=noreply@yourdomain.com
```

## Security Considerations

### Current (Development)
- No authentication on admin dashboard
- In-memory storage (lost on restart)
- Test payment simulation only

### For Production
- Add authentication to `/admin/*` routes
- Migrate to persistent database (PostgreSQL, Mongodb)
- Validate all inputs server-side
- Use HTTPS only
- Implement CORS if needed
- Rate limit API endpoints
- Log all transactions
- Add payment verification via M-Pesa status API
- Encrypt sensitive data

### Payment Security
- Phone numbers validated server-side
- Amounts derived from database (client can't override)
- M-Pesa passkey stored securely in env
- Callback signature verification (if available)
- Transaction ID logging for audit trail

## Deployment

### Vercel
1. Connect GitHub repository
2. Set environment variables in Vercel dashboard
3. Deploy with `vercel deploy`
4. Admin dashboard available at `/admin` on live domain

### Database Migration
When moving from in-memory to database:
1. Replace `admin-events.ts` with DB queries
2. Replace `test-payments.ts` with DB records table
3. Replace `test-emails.ts` with DB emails table
4. Add migrations for schema

### API Changes Needed
- Daraja API credentials validation
- Callback signature verification
- Transaction logging to database
- Email delivery tracking

## Performance Optimization

### Current
- SSR for initial load
- Client-side polling (2-second intervals)
- In-memory caching

### Recommended for Production
- Redis for session storage
- Database indexes on payment queries
- CDN for static assets
- Email queue system for reliability
- Payment status webhook instead of polling

## Monitoring & Logging

### Add Later
- Sentry for error tracking
- PostHog for analytics
- Database query logging
- Payment transaction logging
- Email delivery webhooks from Resend
- M-Pesa callback logging

## Common Issues & Solutions

### Issue: Event changes not reflecting
**Solution**: Event data is fetched client-side on page load. Reload page after enabling event.

### Issue: Payment not appearing in admin
**Solution**: Check browser console for errors. Payment created when form submitted successfully.

### Issue: Email not sending
**Solution**: Without RESEND_API_KEY, email is logged but not sent. Check Admin → Emails for log entry.

### Issue: PDF download fails
**Solution**: Requires jsPDF. Check browser console for errors.

## Future Enhancements

### Phase 2
- [ ] Email notifications
- [ ] SMS confirmations
- [ ] Ticket QR codes
- [ ] Event capacity limits
- [ ] Refund handling
- [ ] Payment receipts

### Phase 3
- [ ] Multiple events support
- [ ] Group bookings
- [ ] Early bird tiers
- [ ] Waitlist management
- [ ] Analytics dashboard
- [ ] Export reports

### Phase 4
- [ ] Mobile app
- [ ] Push notifications
- [ ] Calendar integration
- [ ] Social sharing
- [ ] Guest list management
- [ ] Check-in app

## References

- M-Pesa Daraja: https://developer.safaricom.co.ke/
- Resend: https://resend.com/
- Next.js: https://nextjs.org/
- jsPDF: https://github.com/parallax/jsPDF
- Tailwind CSS: https://tailwindcss.com/

