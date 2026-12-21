import { apiRequest } from "@/lib/api";

export interface ContactSubmission {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  category: string;
  message: string;
}

export async function submitContactMessage(
  submission: ContactSubmission
): Promise<{ id: string; status: string }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { id: string; status: string };
  }>("/contact", {
    method: "POST",
    body: JSON.stringify(submission),
  });

  return response.data;
}
