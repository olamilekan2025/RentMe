export type PropertyType =
  | "Self Contain"
  | "Mini Flat"
  | "Flat"
  | "Duplex"
  | "Detached House";

export type Property = {
  id: string;
  slug: string;
  title: string;
  description: string;
  town: string;
  address: string;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  price: number;
  rentPeriod: "year";
  images: string[];
  features: string[];
  isFeatured: boolean;
  isSample: boolean;
  status: "available" | "rented";
  verificationStatus?:
    | "NOT_SUBMITTED"
    | "PENDING"
    | "UNDER_REVIEW"
    | "VERIFIED"
    | "REJECTED"
    | "SUSPENDED";
};

export function formatRent(price: number) {
  return `₦${price.toLocaleString("en-NG")}/year`;
}
