
export const FRAUD_REPORT_CATEGORIES = [
  "FAKE_PROPERTY",
  "PROPERTY_IMPERSONATION",
  "UNAUTHORIZED_AGENT",
  "UNAUTHORIZED_LANDLORD",
  "SUSPICIOUS_PAYMENT",
  "MISLEADING_PRICE",
  "FAKE_PHOTOS",
  "HARASSMENT",
  "OTHER",
] as const;

export type FraudReportCategory =
  (typeof FRAUD_REPORT_CATEGORIES)[number];

export const FRAUD_REPORT_CATEGORY_LABELS: Record<
  FraudReportCategory,
  string
> = {
  FAKE_PROPERTY: "Fake property listing",
  PROPERTY_IMPERSONATION: "Property impersonation",
  UNAUTHORIZED_AGENT: "Unauthorised agent",
  UNAUTHORIZED_LANDLORD: "Unauthorised landlord",
  SUSPICIOUS_PAYMENT: "Suspicious payment request",
  MISLEADING_PRICE: "Misleading price",
  FAKE_PHOTOS: "Fake or misleading photos",
  HARASSMENT: "Harassment",
  OTHER: "Other",
};
