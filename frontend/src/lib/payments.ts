import { apiRequest } from "@/lib/api";

export const PAYMENT_STATUSES = [
  "SUCCESSFUL",
  "PENDING",
  "FAILED",
  "REFUNDED",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_PURPOSES = [
  "RENT",
  "SECURITY_DEPOSIT",
  "SERVICE_FEE",
  "OTHER",
] as const;

export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number];

export const PAYMENT_PROVIDERS = [
  "OFFLINE",
  "BANK_TRANSFER",
  "CASH",
  "OTHER",
] as const;

export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export interface Payment {
  id: string;
  paymentReference: string;
  amount: number;
  currency: string;
  purpose: PaymentPurpose;
  status: PaymentStatus;
  provider: PaymentProvider;
  providerReference?: string;
  paidAt?: string;
  note?: string;
  createdAt: string;
  property: {
    id: string;
    title: string;
    slug: string;
    town: string;
    type?: string;
    images?: string[];
    status?: string;
  } | null;
  owner: {
    id: string;
    fullName: string;
    role: string;
  } | null;
  tenant?: {
    id: string;
    fullName: string;
    role: string;
  } | null;
  rental?: string;
}

interface RawPayment {
  _id: string;
  paymentReference: string;
  amount: number;
  currency: string;
  purpose: PaymentPurpose;
  status: PaymentStatus;
  provider: PaymentProvider;
  providerReference?: string;
  paidAt?: string;
  note?: string;
  createdAt: string;
  property: {
    _id: string;
    title: string;
    slug: string;
    town: string;
    type?: string;
    images?: string[];
    status?: string;
  } | null;
  owner: {
    _id: string;
    fullName: string;
    role: string;
  } | null;
  tenant?: {
    _id: string;
    fullName: string;
    role: string;
  } | null;
  rental?: string;
}

function normalizePayment(raw: RawPayment): Payment {
  return {
    id: raw._id,
    paymentReference: raw.paymentReference,
    amount: raw.amount,
    currency: raw.currency,
    purpose: raw.purpose,
    status: raw.status,
    provider: raw.provider,
    providerReference: raw.providerReference,
    paidAt: raw.paidAt,
    note: raw.note,
    createdAt: raw.createdAt,
    property: raw.property
      ? {
          id: raw.property._id,
          title: raw.property.title,
          slug: raw.property.slug,
          town: raw.property.town,
          type: raw.property.type,
          images: raw.property.images,
          status: raw.property.status,
        }
      : null,
    owner: raw.owner
      ? {
          id: raw.owner._id,
          fullName: raw.owner.fullName,
          role: raw.owner.role,
        }
      : null,
    tenant: raw.tenant
      ? {
          id: raw.tenant._id,
          fullName: raw.tenant.fullName,
          role: raw.tenant.role,
        }
      : null,
    rental: raw.rental,
  };
}

export async function listMyPayments(): Promise<Payment[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { payments: RawPayment[] };
  }>("/payments/mine");

  return response.data.payments.map(normalizePayment);
}

export async function listManagedPayments(): Promise<Payment[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { payments: RawPayment[] };
  }>("/payments/managed");

  return response.data.payments.map(normalizePayment);
}

export async function recordPayment(input: {
  rentalId: string;
  amount: number;
  purpose: PaymentPurpose;
  status?: PaymentStatus;
  provider?: PaymentProvider;
  providerReference?: string;
  paidAt?: string;
  note?: string;
}): Promise<Payment> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { payment: RawPayment };
  }>("/payments", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return normalizePayment(response.data.payment);
}
