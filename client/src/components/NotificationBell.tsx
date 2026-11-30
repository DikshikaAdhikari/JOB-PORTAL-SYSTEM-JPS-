import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Inbox } from "lucide-react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../lib/notifications";
import type { AppNotification } from "../lib/notifications";
import { timeAgo } from "../lib/jobs";
 
interface NotificationBellProps {
  onViewAll: () => void;
  onOpenLink: (link: string) => void;
}
 
const POLL_MS = 60_000;
 
export const NotificationBell: React.FC<NotificationBellProps> = ({ onViewAll, onOpenLink }) => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
 
  const load = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) setLoading(true);
    try {
      const result = await fetchNotifications(8);
      setItems(result.items);
      setUnread(result.unreadCount);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications.");
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);
 
  // Unread count: load once, then refresh every minute and whenever the tab becomes visible again.
  useEffect(() => {
    load(false);
    const timer = window.setInterval(() => load(false), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") load(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);
 
  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
 
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) load(true);
  };
 
  const handleItemClick = async (item: AppNotification) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setUnread((count) => Math.max(0, count - 1));
      try {
        await markNotificationRead(item.id);
      } catch {
        load(false); // restore the real state if the server refused
      }
    }
    if (item.link) {
      setOpen(false);
      onOpenLink(item.link);
    }
  };
 
  const handleMarkAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    try {
      await markAllNotificationsRead();
    } catch {
      load(false);
    }
  };
 
  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={toggle}
        className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
 
      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Notifications</h3>
            <button
              onClick={handleMarkAll}
              disabled={unread === 0}
              className="text-xs font-semibold text-blue-600 disabled:text-slate-400 flex items-center gap-1 cursor-pointer disabled:cursor-default"
            >
              <CheckCheck size={13} /> Mark all read
            </button>
          </div>
 
          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 && (
              <div className="p-4 space-y-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                ))}
              </div>
            )}
 
            {!loading && error && <p className="p-4 text-xs text-rose-600">{error}</p>}
 
            {!loading && !error && items.length === 0 && (
              <div className="p-8 text-center">
                <Inbox className="mx-auto text-slate-300 mb-2" size={26} />
                <p className="text-xs font-semibold text-slate-500">You're all caught up.</p>
              </div>
            )}
 
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => handleItemClick(item)}
                className={`w-full text-left px-4 py-3 border-b border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex gap-3 cursor-pointer ${
                  item.isRead ? "" : "bg-blue-50/60 dark:bg-blue-950/20"
                }`}
              >
                <span
                  className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${item.isRead ? "bg-transparent" : "bg-blue-600"}`}
                />
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-slate-900 dark:text-white truncate">{item.title}</span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{item.message}</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">{timeAgo(item.createdAt)}</span>
                </span>
              </button>
            ))}
          </div>
 
          <button
            onClick={() => {
              setOpen(false);
              onViewAll();
            }}
            className="w-full py-2.5 text-xs font-bold text-blue-600 hover:bg-slate-50 dark:hover:bg-slate-800 border-t border-slate-100 dark:border-slate-800 cursor-pointer"
          >
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
};
 
export default NotificationBell;
 
