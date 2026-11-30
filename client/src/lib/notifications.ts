import { apiRequest } from "./api";

export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

interface NotificationsResponse {
  success: boolean;
  data: AppNotification[];
  unreadCount: number;
}

export async function fetchNotifications(
  limit = 30,
  unreadOnly = false
): Promise<{ items: AppNotification[]; unreadCount: number }> {
  const query = new URLSearchParams();
  if (limit) query.set("limit", String(limit));
  if (unreadOnly) query.set("unread", "true");

  const res = await apiRequest<NotificationsResponse>(`/notifications?${query.toString()}`);
  return {
    items: Array.isArray(res.data) ? res.data : [],
    unreadCount: typeof res.unreadCount === "number" ? res.unreadCount : 0,
  };
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiRequest(`/notifications/read-all`, { method: "PATCH" });
}

export async function deleteNotification(id: string): Promise<void> {
  await apiRequest(`/notifications/${id}`, { method: "DELETE" });
}
