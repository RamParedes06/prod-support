const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

// ── Types ──────────────────────────────────────────────────────────────────

export type SupportDoorStatus = "available" | "occupied" | "penciled";

export type DoorStatus = SupportDoorStatus | "maintenance" | "reserved";

export interface Door {
  _id: string;
  number: number;
  size: string;
  status: DoorStatus;
  transactionNumber: string | null;
  penciledBy?: string | null;
  penciledUntil?: string | null;
  updatedAt?: string;
}

export type TransactionStatus =
  | "READY_FOR_PICKUP"
  | "COMPLETED"
  | "pending"
  | "active"
  | "completed"
  | "cancelled"
  | "expired";

export interface Payment {
  _id?: string;
  id?: string;
  narwhalId?: string;
  amount?: number;
  paymentChannel?: string;
  type?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AddTransactionPaymentPayload {
  paymentId?: string;
  referenceNumber?: string;
  amount?: number;
  paymentChannel?: string;
  type?: string;
  status?: string;
}

export interface OrderPricing {
  extraCharge?: string;
  totalAmount?: string;
  [key: string]: unknown;
}

export interface UpdateTransactionWashPayload {
  merchantName?: string;
  location?: string;
  load?: number;
  price?: number;
  totalPrice?: number;
  extraCharge?: number;
  totalAmount?: number;
}

export interface Transaction {
  _id: string;
  id: string;
  lockerId: string;
  status: TransactionStatus;
  qpin: string;
  doors: Door[];
  payment?: Payment | null;
  payments?: Payment[];
  merchantName?: string;
  location?: string;
  load?: number;
  price?: number;
  totalPrice?: number;
  orderPricing?: OrderPricing;
  updatedAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthUser {
  _id?: string;
  id?: string;
  email?: string;
  name?: string;
  role?: string;
}

export interface AuthSession {
  email: string;
  name?: string;
  role?: string;
  token?: string;
  loggedInAt: string;
}

export const AUTH_STORAGE_KEY = "qube_support_auth_v1";

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { token?: string };
    if (parsed?.token) {
      return { Authorization: `Bearer ${parsed.token}` };
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

export const STATIC_SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@qubesmartlocker.com";
export const STATIC_SUPPORT_PASSWORD =
  process.env.NEXT_PUBLIC_SUPPORT_PASSWORD ?? "QubeSupport2026!";
const STATIC_BEARER_TOKEN =
  process.env.NEXT_PUBLIC_SUPPORT_BEARER_TOKEN ?? "qube-support-static-bearer-token";

// ── Endpoints ──────────────────────────────────────────────────────────────

/** Local static login (does not call backend /login) */
export async function loginSupport(payload: LoginPayload): Promise<AuthSession> {
  const email = payload.email.trim().toLowerCase();
  const expectedEmail = STATIC_SUPPORT_EMAIL.trim().toLowerCase();

  if (email !== expectedEmail || payload.password !== STATIC_SUPPORT_PASSWORD) {
    throw new Error("Invalid email or password.");
  }

  return {
    email: STATIC_SUPPORT_EMAIL,
    name: "Qube Support",
    role: "support",
    token: STATIC_BEARER_TOKEN,
    loggedInAt: new Date().toISOString(),
  };
}

/** GET /support/lockers/:lockerId/doors */
export async function getDoors(lockerId: string): Promise<Door[]> {
  const res = await fetch(`${BASE_URL}/support/lockers/${lockerId}/doors`, {
    headers: { ...getAuthHeaders() },
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  // Normalise: API may return an array directly or wrap it in an object
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.doors)) return data.doors;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

/** PATCH /support/transactions/:id/status */
export async function updateTransactionStatus(
  transactionId: string,
  status: TransactionStatus
): Promise<Transaction> {
  const res = await fetch(`${BASE_URL}/support/transactions/${transactionId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return normaliseTransaction(data);
}

/** PATCH /support/transactions/:id/doors */
export async function assignDoors(
  transactionId: string,
  doorIds: string[],
  doorStatus?: DoorStatus
): Promise<Transaction> {
  const body: { doorIds: string[]; doorStatus?: DoorStatus } = { doorIds };
  if (doorStatus) body.doorStatus = doorStatus;

  const res = await fetch(`${BASE_URL}/support/transactions/${transactionId}/doors`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return normaliseTransaction(data);
}

/** PATCH /support/transactions/:id/payment */
export async function addTransactionPayment(
  transactionId: string,
  payload: AddTransactionPaymentPayload
): Promise<Transaction> {
  const res = await fetch(
    `${BASE_URL}/support/transactions/${encodeURIComponent(transactionId)}/payment`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  const data = await res.json();
  return normaliseTransaction(data);
}

/** PATCH /transactions/:id/wash */
export async function updateTransactionWash(
  transactionId: string,
  payload: UpdateTransactionWashPayload
): Promise<Transaction> {
  const res = await fetch(
    `${BASE_URL}/transactions/${encodeURIComponent(transactionId)}/wash`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  const data = await res.json();
  return normaliseTransaction(data);
}

/** PATCH /support/doors/status */
export async function updateDoorStatus(
  doorId: string,
  status: SupportDoorStatus
): Promise<Door> {
  const res = await fetch(`${BASE_URL}/support/doors/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ doorId, status }),
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  const data = (await res.json()) as Record<string, unknown>;
  return (data?.data ?? data?.door ?? data) as Door;
}

// ── Helpers ────────────────────────────────────────────────────────────────

async function extractErrorMessage(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as { message?: string | string[]; error?: string };
    if (Array.isArray(parsed.message)) return parsed.message.join(", ");
    if (typeof parsed.message === "string" && parsed.message) return parsed.message;
    if (typeof parsed.error === "string" && parsed.error) return parsed.error;
  } catch {
    // Response is plain text
  }
  return text || `Request failed with status ${res.status}`;
}

function normaliseTransaction(data: Record<string, unknown>): Transaction {
  const tx = (data?.data ?? data) as Record<string, unknown>;
  return {
    ...tx,
    doors: Array.isArray(tx.doors) ? tx.doors : [],
  } as Transaction;
}
