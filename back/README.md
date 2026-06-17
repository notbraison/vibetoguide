# M-Pesa Bun Backend

Bun server exposing the M-Pesa STK Push flow for the Next.js frontend.

## Requirements

- [Bun](https://bun.sh) ≥ 1.0
- A [Safaricom Daraja](https://developer.safaricom.co.ke) account (sandbox is free)
- A publicly accessible callback URL — use [ngrok](https://ngrok.com) locally




## Exposing the callback URL locally (ngrok)

Safaricom needs to reach `/mpesa-callback` from the internet:

```bash
npx ngrok http 3001
# Copy the https://xxxx.ngrok.io URL into .env → CALLBACK_URL
CALLBACK_URL=https://xxxx.ngrok.io/mpesa-callback
```

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/stk-push` | Initiate STK Push — `{ name, email, phone, ticketType }` |
| `GET` | `/check-status?checkoutRequestId=` | Poll payment status |
| `POST` | `/send-ticket` | Send ticket confirmation email |
| `POST` | `/mpesa-callback` | Safaricom payment result webhook |
| `GET/POST` | `/admin/event` | Read / update / reset event config |
| `GET/POST` | `/admin/test-email` | List or clear captured test emails |
| `GET/POST` | `/admin/test-payment` | Manage test payments |
| `GET` | `/health` | Health check |

### POST /stk-push

```json
{ "name": "Jane Doe", "email": "jane@example.com", "phone": "0712345678", "ticketType": "regular" }
```
Response:
```json
{ "checkoutRequestId": "ws_CO_...", "merchantRequestId": "..." }
```

### GET /check-status

```
GET /check-status?checkoutRequestId=ws_CO_...
```
Response:
```json
{ "status": "PENDING" | "SUCCESS" | "CANCELLED", "transactionId": "RBX...", "error": "..." }
```

### POST /admin/event

Update event config:
```json
{ "name": "Nairobi Trail Run", "date": "2025-03-15", "time": "07:00", "meetupPoint": "Karura Gate" }
```
Add / change pricing tiers:
```json
{ "tiers": [{ "id": "early", "label": "Early Bird", "price": 300 }, { "id": "regular", "label": "Regular", "price": 500 }] }
```
Reset to defaults:
```json
{ "reset": true }
```

### POST /admin/test-payment

```json
{ "action": "create", "phone": "0712345678", "amount": 500, "ticketType": "regular" }
{ "action": "complete", "checkoutRequestId": "TEST_...", "transactionId": "REC123" }
{ "action": "fail", "checkoutRequestId": "TEST_...", "reason": "Insufficient funds" }
{ "action": "clear" }
```

## Production checklist

- [ ] Replace in-memory store (`store.js`) with a real database
- [ ] Add authentication middleware to `/admin/*` routes
- [ ] Set `FRONTEND_ORIGIN` to your actual domain (not `*`)
- [ ] Verify M-Pesa webhook signatures when Safaricom supports it
- [ ] Add rate limiting (e.g. via a reverse proxy or middleware)
- [ ] Store `CONSUMER_KEY`, `CONSUMER_SECRET`, `PASS_KEY` in a secrets manager
- [ ] Set `MPESA_ENV=production` and use your real short code / paybill