import { apiRequest } from "@/lib/api";

export type StoredRentalStatus = "ACTIVE" | "TERMINATED";

// Derived server-side from stored status + dates.
export type DerivedRentalStatus =
  | "UPCOMING"
  | "ACTIVE"
  | "EXPIRING_SOON"
  | "EXPIRED"
  | "TERMINATED";

export type RentPeriod = "MONTHLY" | "QUARTERLY" | "YEARLY";

export interface Rental {
  id: string;
  agreementReference: string;
  status: StoredRentalStatus;
  derivedStatus: DerivedRentalStatus;
  startDate: string;
  endDate: string;
  rentAmount: number;
  rentPeriod: RentPeriod;
  securityDeposit?: number;
  terminationReason?: string;
  terminatedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  property: {
    id: string;
    title: string;
    slug: string;
    town: string;
    address?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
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
}

interface RawRental {
  _id: string;
  agreementReference: string;
  status: StoredRentalStatus;
  derivedStatus: DerivedRentalStatus;
  startDate: string;
  endDate: string;
  rentAmount: number;
  rentPeriod: RentPeriod;
  securityDeposit?: number;
  terminationReason?: string;
  terminatedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  property: {
    _id: string;
    title: string;
    slug: string;
    town: string;
    address?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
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
}

function normalizeRental(raw: RawRental): Rental {
  return {
    id: raw._id,
    agreementReference: raw.agreementReference,
    status: raw.status,
    derivedStatus: raw.derivedStatus,
    startDate: raw.startDate,
    endDate: raw.endDate,
    rentAmount: raw.rentAmount,
    rentPeriod: raw.rentPeriod,
    securityDeposit: raw.securityDeposit,
    terminationReason: raw.terminationReason,
    terminatedAt: raw.terminatedAt,
    notes: raw.notes,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    property: raw.property
      ? {
          id: raw.property._id,
          title: raw.property.title,
          slug: raw.property.slug,
          town: raw.property.town,
          address: raw.property.address,
          type: raw.property.type,
          bedrooms: raw.property.bedrooms,
          bathrooms: raw.property.bathrooms,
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
  };
}

export async function listMyRentals(): Promise<Rental[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { rentals: RawRental[] };
  }>("/rentals/mine");

  return response.data.rentals.map(normalizeRental);
}

export async function listManagedRentals(): Promise<Rental[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { rentals: RawRental[] };
  }>("/rentals/managed");

  return response.data.rentals.map(normalizeRental);
}

export async function createRental(input: {
  propertyId: string;
  tenantId: string;
  applicationId?: string;
  startDate: string;
  endDate: string;
  rentAmount: number;
  rentPeriod: RentPeriod;
  securityDeposit?: number;
  notes?: string;
}): Promise<Rental> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { rental: RawRental };
  }>("/rentals", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return normalizeRental(response.data.rental);
}

export async function terminateRental(
  rentalId: string,
  reason?: string
): Promise<Rental> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { rental: RawRental };
  }>(`/rentals/${rentalId}/terminate`, {
    method: "PATCH",
    body: JSON.stringify({ reason }),
  });

  return normalizeRental(response.data.rental);
}
