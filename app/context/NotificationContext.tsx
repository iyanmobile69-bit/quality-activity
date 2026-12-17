"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useUser } from "./UserContext";

export interface AppNotification {
  id: number;
  recipientSlug: string;
  actorSlug: string;
  type: "task" | "deploy" | "calendar";
  title: string;
  message: string;
  href: string;
  createdAt: string;
  isRead: boolean;
}

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markAsRead: (notificationId: number) => void;
  markAllAsRead: () => void;
  deleteNotification: (notificationId: number) => void;
  deleteAllNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useUser();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    let lastJson = "";

    const syncNotifications = () => {
      fetch(
        `/api/notifications?userSlug=${encodeURIComponent(currentUser.slug)}`,
        { cache: "no-store" }
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data?.notifications) return;
          const nextJson = JSON.stringify(data.notifications);
          if (nextJson !== lastJson) {
            lastJson = nextJson;
            setNotifications(data.notifications);
          }
        })
        .catch(() => {});
    };

    syncNotifications();
    const timer = setInterval(syncNotifications, 3000);
    window.addEventListener("focus", syncNotifications);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", syncNotifications);
    };
  }, [currentUser]);

  const markAsRead = useCallback(
    (notificationId: number) => {
      if (!currentUser) return;
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "markRead",
          userSlug: currentUser.slug,
          notificationId,
        }),
      }).catch(() => {});
    },
    [currentUser]
  );

  const markAllAsRead = useCallback(() => {
    if (!currentUser) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "markAllRead",
        userSlug: currentUser.slug,
      }),
    }).catch(() => {});
  }, [currentUser]);

  const deleteNotification = useCallback(
    (notificationId: number) => {
      if (!currentUser) return;
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete",
          userSlug: currentUser.slug,
          notificationId,
        }),
      }).catch(() => {});
    },
    [currentUser]
  );

  const deleteAllNotifications = useCallback(() => {
    if (!currentUser) return;
    setNotifications([]);
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "deleteAll",
        userSlug: currentUser.slug,
      }),
    }).catch(() => {});
  }, [currentUser]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        deleteAllNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used inside NotificationProvider");
  }
  return ctx;
}
