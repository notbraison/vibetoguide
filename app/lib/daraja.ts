const MPESA_ENV = process.env.MPESA_ENV || 'sandbox'

const SANDBOX_URLS = {
  oauth: 'https://sandbox.safaricom.co.ke/oauth/v1/generate',
  stkPush: 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
  stkQuery: 'https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query',
}

const LIVE_URLS = {
  oauth: 'https://api.safaricom.co.ke/oauth/v1/generate',
  stkPush: 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
  stkQuery: 'https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query',
}

const urls = MPESA_ENV === 'production' ? LIVE_URLS : SANDBOX_URLS

async function getOAuthToken(): Promise<string> {
  const consumerKey = process.env.MPESA_CONSUMER_KEY
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET

  if (!consumerKey || !consumerSecret) {
    throw new Error('Missing MPESA_CONSUMER_KEY or MPESA_CONSUMER_SECRET')
  }

  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64')

  const response = await fetch(`${urls.oauth}?grant_type=client_credentials`, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`OAuth token request failed: ${response.status} ${text}`)
  }

  const data = (await response.json()) as { access_token: string }
  return data.access_token
}

export async function initiateStkPush(
  phoneNumber: string,
  amount: number,
  accountReference: string,
  transactionDesc: string
): Promise<{ checkoutRequestId: string; merchantRequestId: string } | { error: string }> {
  try {
    const token = await getOAuthToken()
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)
    const shortcode = process.env.MPESA_SHORTCODE
    const passkey = process.env.MPESA_PASSKEY

    if (!shortcode || !passkey) {
      throw new Error('Missing MPESA_SHORTCODE or MPESA_PASSKEY')
    }

    const password = Buffer.from(shortcode + passkey + timestamp).toString('base64')

    const payload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: phoneNumber,
      PartyB: shortcode,
      PhoneNumber: phoneNumber,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: accountReference,
      TransactionDesc: transactionDesc,
    }

    const response = await fetch(urls.stkPush, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const text = await response.text()
      console.error('[Daraja] STK Push request failed:', response.status, text)
      return { error: `STK Push failed: ${response.status}` }
    }

    const data = (await response.json()) as {
      CheckoutRequestID: string
      MerchantRequestID: string
      ResponseCode: string
      ResponseDescription: string
    }

    console.log('[Daraja] STK Push initiated:', data)

    if (data.ResponseCode !== '0') {
      return { error: data.ResponseDescription || 'STK Push request failed' }
    }

    return {
      checkoutRequestId: data.CheckoutRequestID,
      merchantRequestId: data.MerchantRequestID,
    }
  } catch (error) {
    console.error('[Daraja] initiateStkPush error:', error)
    return { error: error instanceof Error ? error.message : 'Unknown error' }
  }
}

export async function queryStkStatus(
  checkoutRequestId: string
): Promise<
  | { status: 'SUCCESS'; transactionId: string }
  | { status: 'CANCELLED' }
  | { status: 'PENDING' }
  | { status: 'ERROR'; message: string }
> {
  try {
    const token = await getOAuthToken()
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)
    const shortcode = process.env.MPESA_SHORTCODE
    const passkey = process.env.MPESA_PASSKEY

    if (!shortcode || !passkey) {
      throw new Error('Missing MPESA_SHORTCODE or MPESA_PASSKEY')
    }

    const password = Buffer.from(shortcode + passkey + timestamp).toString('base64')

    const payload = {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }

    const response = await fetch(urls.stkQuery, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const text = await response.text()
      console.error('[Daraja] STK Query failed:', response.status, text)
      return { status: 'ERROR', message: `Query failed: ${response.status}` }
    }

    const data = (await response.json()) as {
      ResultCode: number
      ResultDesc: string
      MpesaReceiptNumber?: string
    }

    console.log('[Daraja] STK Query result:', data)

    if (data.ResultCode === 0) {
      return {
        status: 'SUCCESS',
        transactionId: data.MpesaReceiptNumber || 'PENDING_RECEIPT',
      }
    } else if (data.ResultCode === 1032) {
      return { status: 'CANCELLED' }
    } else {
      return { status: 'PENDING' }
    }
  } catch (error) {
    console.error('[Daraja] queryStkStatus error:', error)
    return { status: 'ERROR', message: error instanceof Error ? error.message : 'Unknown error' }
  }
}
