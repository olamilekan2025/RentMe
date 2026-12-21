import { apiRequest } from "@/lib/api";

export const NOTIFICATION_TYPES = [
  "ACCOUNT",
  "VERIFICATION",
  "SECURITY",
  "ENQUIRY",
  "LISTING",
  "INSPECTION",
  "DEAL",
  "COMMISSION",
  "REVIEW",
  "SUPPORT",
  "APPLICATION",
  "RENTAL",
  "PAYMENT",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  readAt?: string;
  createdAt: string;
}

export interface NotificationPagination {
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}

interface ListResponse {
  success: boolean;
  message: string;
  data: {
    notifications: Array<{
      _id: string;
      type: NotificationType;
      title: string;
      message: string;
      link?: string;
      readAt?: string;
      createdAt: string;
    }>;
    unreadCount: number;
    stats: { total: number; unread: number; read: number };
    pagination: NotificationPagination;
  };
}

function normalize(
  raw: ListResponse["data"]["notifications"][number]
): AppNotification {
  return {
    id: raw._id,
    type: raw.type,
    title: raw.title,
    message: raw.message,
    link: raw.link,
    readAt: raw.readAt,
    createdAt: raw.createdAt,
  };
}

export async function listNotifications(params?: {
  page?: number;
  unread?: boolean;
  read?: boolean;
  type?: NotificationType;
  search?: string;
}): Promise<{
  notifications: AppNotification[];
  unreadCount: number;
  stats: { total: number; unread: number; read: number };
  pagination: NotificationPagination;
}> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.unread) query.set("unread", "true");
  if (params?.read) query.set("read", "true");
  if (params?.type) query.set("type", params.type);
  if (params?.search?.trim()) query.set("search", params.search.trim());

  const suffix = query.size > 0 ? `?${query.toString()}` : "";
  const response = await apiRequest<ListResponse>(`/notifications${suffix}`);

  return {
    notifications: response.data.notifications.map(normalize),
    unreadCount: response.data.unreadCount,
    stats: response.data.stats,
    pagination: response.data.pagination,
  };
}

export async function getUnreadNotificationCount(): Promise<number> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { count: number };
  }>("/notifications/unread-count");

  return response.data.count;
}

export async function markNotificationRead(
  id: string
): Promise<AppNotification> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: {
      notification: {
        _id: string;
        type: NotificationType;
        title: string;
        message: string;
        link?: string;
        readAt?: string;
        createdAt: string;
      };
    };
  }>(`/notifications/${id}/read`, { method: "PATCH" });

  return normalize(response.data.notification);
}

export async function markAllNotificationsRead(): Promise<number> {
  const response = await apiRequest<{
    success: boolean;
    message: string;
    data: { markedCount: number };
  }>("/notifications/read-all", { method: "POST" });

  return response.data.markedCount;
}

export async function deleteNotification(id: string): Promise<void> {
  await apiRequest(`/notifications/${id}`, { method: "DELETE" });
}
