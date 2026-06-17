const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";

export class ApiError extends Error {
  status: number;
  payload: any;
  constructor(message: string, status: number, payload: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${path}`;
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      ...init,
    });
  } catch (err: any) {
    throw new ApiError(err?.message || "Network error", 0, null);
  }

  let body: any = null;
  const text = await res.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  if (!res.ok) {
    const msg =
      (body && (body.error || body.message)) || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, body);
  }
  return body as T;
}

export type TicketType = "earlyBird" | "regular";

export interface EventConfig {
  name: string;
  date: string;
  time: string;
  meetupLocation: string;
  destination: string;
  contactPhone: string;
  earlyBirdPrice: number;
  earlyBirdCutoff: string;
  regularPrice: number;
  active: boolean;
}

export interface StkPushPayload {
  name: string;
  email: string;
  phone: string;
  ticketType: TicketType;
}

export interface StkPushResponse {
  checkoutRequestId: string;
}

export interface StatusResponse {
  status: "PENDING" | "SUCCESS" | "CANCELLED";
  transactionId?: string;
  error?: string;
  amount?: number;
}

export interface SendTicketPayload {
  name: string;
  email: string;
  phone: string;
  ticketType: TicketType;
  amount: number;
  transactionId: string;
  checkoutRequestId: string;
}

export interface TestPayment {
  checkoutRequestId: string;
  name: string;
  email: string;
  phone: string;
  amount: number;
  status: "PENDING" | "SUCCESS" | "CANCELLED";
  createdAt: string;
}

export interface TestEmail {
  id: string;
  to: string;
  subject: string;
  html: string;
  sentAt: string;
}

export const api = {
  getEvent: () => request<EventConfig>("/api/admin/event", { method: "GET" }),
  getPublicEvent: () => request<EventConfig>("/api/event"),
  stkPush: (body: StkPushPayload) =>
    request<StkPushResponse>("/api/stk-push", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  checkStatus: (checkoutRequestId: string) =>
    request<StatusResponse>(
      `/api/check-status?checkoutRequestId=${encodeURIComponent(checkoutRequestId)}`,
    ),
  sendTicket: (body: SendTicketPayload) =>
    request<{ ok: boolean }>("/api/send-ticket", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  adminLogin: (password: string) =>
    request<{ ok: boolean }>("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),
  adminLogout: () =>
    request<{ ok: boolean }>("/api/admin/logout", { method: "POST" }),
  adminMe: () => request<{ ok: boolean }>("/api/admin/me"),
  updateEvent: (body: Partial<EventConfig>) =>
    request<EventConfig>("/api/admin/event", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listTestPayments: () =>
    request<{ payments: TestPayment[] }>("/api/admin/test-payment").then(
      (res) => res.payments || [],
    ),
  simulatePayment: (body: {
    checkoutRequestId: string;
    status: "SUCCESS" | "CANCELLED";
    transactionId?: string;
    error?: string;
  }) =>
    request<{ ok: boolean }>("/api/admin/test-payment", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listTestEmails: () =>
    request<{ emails: TestEmail[] }>("/api/admin/test-email").then(
      (res) => res.emails || [],
    ),
  getTestEmail: (id: string) =>
    request<{ emails: TestEmail[] }>("/api/admin/test-email").then(
      (res) => (res.emails || []).find((e) => e.id === id) as TestEmail,
    ),
};
