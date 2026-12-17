"use client";

import {
  Bell,
  CalendarDays,
  CheckCheck,
  ClipboardList,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  useNotifications,
  type AppNotification,
} from "../context/NotificationContext";

interface NotificationBellProps {
  onNavigate?: () => void;
}

function getTypeStyle(type: AppNotification["type"]) {
  if (type === "deploy") {
    return {
      icon: <Send className="h-4 w-4" />,
      badgeClass: "bg-purple-500/20 text-purple-300 ring-1 ring-purple-400/30",
    };
  }
  if (type === "calendar") {
    return {
      icon: <CalendarDays className="h-4 w-4" />,
      badgeClass: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30",
    };
  }
  return {
    icon: <ClipboardList className="h-4 w-4" />,
    badgeClass: "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30",
  };
}

export default function NotificationBell({ onNavigate }: NotificationBellProps) {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useNotifications();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 72, left: 16 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const panelWidth = Math.min(360, window.innerWidth - 24);
      const top = Math.min(rect.bottom + 10, window.innerHeight - 160);
      const left = Math.max(
        12,
        Math.min(rect.left, window.innerWidth - panelWidth - 12)
      );
      setPos({ top, left });
    }
    setOpen((prev) => !prev);
  };

  const handleSelect = (item: AppNotification) => {
    if (!item.isRead) {
      markAsRead(item.id);
    }
    setOpen(false);
    onNavigate?.();
    router.push(item.href);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggleOpen}
        aria-label="Notifikasi"
        title="Notifikasi"
        className="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-200 transition hover:bg-white/10 hover:text-white"
      >
        <Bell className={`h-4 w-4 ${unreadCount > 0 ? "text-cyan-300" : ""}`} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm shadow-rose-500/60">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-[9999] flex max-h-[75vh] w-[min(360px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-zinc-900/95 shadow-2xl shadow-black/70 backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-cyan-300" />
                <span className="text-sm font-semibold text-white">
                  Notifikasi
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300 ring-1 ring-rose-500/30">
                    {unreadCount} baru
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    title="Tandai semua sudah dibaca"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/5 px-2 py-1 text-[11px] font-medium text-cyan-300 transition hover:bg-white/10"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Dibaca</span>
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={deleteAllNotifications}
                    title="Hapus semua notifikasi saya"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-300 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus semua</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup notifikasi"
                  className="cursor-pointer rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 divide-y divide-white/5 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-zinc-400">
                  Belum ada notifikasi.
                </div>
              ) : (
                notifications.map((item) => {
                  const style = getTypeStyle(item.type);
                  return (
                    <div
                      key={item.id}
                      className={`group flex w-full items-start gap-2 px-4 py-3 transition hover:bg-white/[0.06] ${
                        item.isRead ? "opacity-70" : "bg-cyan-500/[0.06]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelect(item)}
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.badgeClass}`}
                        >
                          {style.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-white">
                              {item.title}
                            </p>
                            {!item.isRead && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">
                            {item.message}
                          </p>
                          <p className="mt-1 text-[10px] text-zinc-500">
                            {item.createdAt}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(item.id);
                        }}
                        aria-label="Hapus notifikasi"
                        title="Hapus notifikasi ini"
                        className="mt-0.5 shrink-0 cursor-pointer rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
