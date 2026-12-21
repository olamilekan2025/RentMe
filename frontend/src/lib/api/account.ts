import { apiRequest } from "@/lib/api";

export interface AccountUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  emailVerifiedAt?: string;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  accountUpdates: boolean;
  verificationUpdates: boolean;
  securityAlerts: boolean;
}

export interface UserSession {
  id: string;
  userAgent?: string;
  ipAddress?: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export async function updateMyProfile(input: {
  fullName?: string;
  phone?: string;
}): Promise<AccountUser> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { user: AccountUser };
  }>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data.user;
}

export async function changeMyPassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ requiresRelogin: boolean }> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { requiresRelogin: boolean };
  }>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(input),
  });

  return response.data;
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { preferences: NotificationPreferences };
  }>("/auth/notification-preferences");

  return response.data.preferences;
}

export async function updateNotificationPreferences(
  input: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { preferences: NotificationPreferences };
  }>("/auth/notification-preferences", {
    method: "PATCH",
    body: JSON.stringify(input),
  });

  return response.data.preferences;
}

export async function listMySessions(): Promise<UserSession[]> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { sessions: UserSession[] };
  }>("/auth/sessions");

  return response.data.sessions;
}

export async function revokeMySession(id: string): Promise<void> {
  await apiRequest(`/auth/sessions/${id}`, { method: "DELETE" });
}

export async function revokeOtherSessions(): Promise<number> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { revokedCount: number };
  }>("/auth/sessions/revoke-others", { method: "POST" });

  return response.data.revokedCount;
}
