import { apiRequest } from "@/lib/api";

export type EnquiryStatus =
  | "NEW"
  | "CONTACTED"
  | "VIEWING_SCHEDULED"
  | "RESOLVED"
  | "CLOSED";

export const ENQUIRY_STATUSES: EnquiryStatus[] = [
  "NEW",
  "CONTACTED",
  "VIEWING_SCHEDULED",
  "RESOLVED",
  "CLOSED",
];

export interface ReceivedEnquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  property: {
    id: string;
    title: string;
    slug: string;
    town: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    price?: number;
    images?: string[];
  } | null;
  houseSeeker: {
    fullName: string;
    email: string;
    phone?: string;
  } | null;
  recipient?: {
    fullName: string;
    role: string;
  } | null;
}

export async function createEnquiry(
  propertyId: string,
  input: {
    fullName: string;
    email: string;
    phone: string;
    message: string;
  }
): Promise<{ id: string; status: EnquiryStatus }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { enquiry: { _id: string; status: EnquiryStatus } };
  }>(`/enquiries/${propertyId}`, {
    method: "POST",
    body: JSON.stringify(input),
  });

  return {
    id: response.data.enquiry._id,
    status: response.data.enquiry.status,
  };
}

export interface MyEnquiry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  property: {
    id: string;
    title: string;
    slug: string;
    town: string;
    address?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    price?: number;
    rentPeriod?: string;
    images?: string[];
    status?: string;
  } | null;
  recipient: {
    fullName: string;
    role: string;
  } | null;
}

interface RawEnquiryProperty {
  _id: string;
  title: string;
  slug: string;
  town: string;
  address?: string;
  type?: string;
  bedrooms?: number;
  bathrooms?: number;
  price?: number;
  rentPeriod?: string;
  images?: string[];
  status?: string;
}

export async function listMyEnquiries(): Promise<MyEnquiry[]> {
  const response = await apiRequest<{
    success: boolean;
    data: {
      enquiries: Array<{
        _id: string;
        fullName: string;
        email: string;
        phone: string;
        message: string;
        status: EnquiryStatus;
        createdAt: string;
        property: RawEnquiryProperty | null;
        recipient: { _id: string; fullName: string; role: string } | null;
      }>;
    };
  }>("/enquiries/mine");

  return response.data.enquiries.map((enquiry) => ({
    id: enquiry._id,
    fullName: enquiry.fullName,
    email: enquiry.email,
    phone: enquiry.phone,
    message: enquiry.message,
    status: enquiry.status,
    createdAt: enquiry.createdAt,
    property: enquiry.property
      ? {
          id: enquiry.property._id,
          title: enquiry.property.title,
          slug: enquiry.property.slug,
          town: enquiry.property.town,
          address: enquiry.property.address,
          type: enquiry.property.type,
          bedrooms: enquiry.property.bedrooms,
          bathrooms: enquiry.property.bathrooms,
          price: enquiry.property.price,
          rentPeriod: enquiry.property.rentPeriod,
          images: enquiry.property.images,
          status: enquiry.property.status,
        }
      : null,
    recipient: enquiry.recipient
      ? {
          fullName: enquiry.recipient.fullName,
          role: enquiry.recipient.role,
        }
      : null,
  }));
}

export async function listReceivedEnquiries(): Promise<ReceivedEnquiry[]> {
  const response = await apiRequest<{
    success: boolean;
    data: { enquiries: ReceivedEnquiry[] };
  }>("/enquiries/received");

  return response.data.enquiries;
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: EnquiryStatus
): Promise<ReceivedEnquiry> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { enquiry: ReceivedEnquiry };
  }>(`/enquiries/${enquiryId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

  return response.data.enquiry;
}
