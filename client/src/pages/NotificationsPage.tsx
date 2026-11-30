import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Trash2, RefreshCw, AlertCircle, Inbox } from "lucide-react";
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../lib/notifications";
import type { AppNotification } from "../lib/notifications";
import { timeAgo } from "../lib/jobs";
 
interface NotificationsPageProps {
  onOpenLink: (link: string) => void;
}
 
export const NotificationsPage: React.FC<NotificationsPageProps> = ({ onOpenLink }) => {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "unread">("all");
 
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchNotifications(100);
      setItems(result.items);
      setUnread(result.unreadCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);
 
  useEffect(() => {
    load();
  }, [load]);
 
  const handleOpen = async (item: AppNotification) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setUnread((c) => Math.max(0, c - 1));
      try {
        await markNotificationRead(item.id);
      } catch {
        load();
      }
    }
    if (item.link) onOpenLink(item.link);
  };
 
  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update notifications.");
    }
  };
 
  const handleDelete = async (item: AppNotification) => {
    try {
      await deleteNotification(item.id);
      setItems((prev) => prev.filter((n) => n.id !== item.id));
      if (!item.isRead) setUnread((c) => Math.max(0, c - 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the notification.");
    }
  };
 
  const visible = filter === "unread" ? items.filter((n) => !n.isRead) : items;
 
  return (
    <div className="bg-slate-50 dark:bg-[#0b0f19] min-h-screen py-10 transition-colors">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Bell size={24} className="text-blue-600" /> Notifications
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {unread > 0 ? `${unread} unread` : "Everything is read"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={load}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Refresh"
            >
              <RefreshCw size={15} />
            </button>
            <button
              onClick={handleMarkAll}
              disabled={unread === 0}
              className="px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white disabled:opacity-40 flex items-center gap-1.5 cursor-pointer disabled:cursor-default"
            >
              <CheckCheck size={14} /> Mark all read
            </button>
          </div>
        </div>
 
        <div className="flex gap-2 mb-4">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                filter === f
                  ? "bg-[#172554] dark:bg-blue-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
 
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
 
        {loading && (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-2xl bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        )}
 
        {!loading && visible.length === 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-800">
            <Inbox className="mx-auto text-slate-300 mb-2" size={32} />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              {filter === "unread" ? "No unread notifications." : "No notifications yet."}
            </p>
          </div>
        )}
 
        {!loading && (
          <ul className="space-y-3">
            {visible.map((item) => (
              <li
                key={item.id}
                className={`rounded-2xl border p-4 flex items-start gap-3 ${
                  item.isRead
                    ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    : "bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900"
                }`}
              >
                <button onClick={() => handleOpen(item)} className="flex-1 text-left min-w-0 cursor-pointer">
                  <span className="flex items-center gap-2">
                    {!item.isRead && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.title}</span>
                  </span>
                  <span className="block text-sm text-slate-600 dark:text-slate-400 mt-1 break-words">{item.message}</span>
                  <span className="block text-xs text-slate-400 mt-1">{timeAgo(item.createdAt)}</span>
                </button>
                <button
                  onClick={() => handleDelete(item)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  aria-label="Delete notification"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
 
export default NotificationsPage;
 
