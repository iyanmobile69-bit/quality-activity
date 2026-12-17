"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ALL_MEMBERS, type TeamMember } from "../data/team";

export type UserRole = TeamMember["role"];

export const ROLE_OPTIONS: UserRole[] = [
  "Manager",
  "Supervisor",
  "Foreman",
  "Staf",
  "PKL",
];

export interface UserAccount {
  id: number;
  slug: string;
  name: string;
  email: string;
  role: UserRole;
  password: string;
  avatarUrl?: string;
}

const fallbackUsers: UserAccount[] = ALL_MEMBERS.map((member, index) => ({
  id: index + 1,
  slug: member.slug,
  name: member.name,
  email: `${member.slug}@quality.com`,
  role: member.role,
  password: "123456",
}));

const SESSION_KEY = "qa_current_user_id";
const LAST_ACTIVITY_KEY = "qa_last_activity_at";
const INACTIVITY_LIMIT_MS = 60 * 60 * 1000; // 1 jam
const STORE_EVENT = "qa-store-update";

function subscribeStore(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORE_EVENT, callback);
  };
}

function getSessionSnapshot(): string | null {
  return window.localStorage.getItem(SESSION_KEY);
}

function getServerNull(): null {
  return null;
}

interface UserContextValue {
  users: UserAccount[];
  currentUser: UserAccount | null;
  login: (
    username: string,
    password: string
  ) => Promise<{ ok: boolean; message: string; slug?: string }>;
  logout: () => void;
  addUser: (input: {
    name: string;
    email: string;
    role: UserRole;
    password: string;
  }) => Promise<{ ok: boolean; message: string }>;
  deleteUser: (id: number) => void;
  updateUserRole: (id: number, role: UserRole) => void;
  resetPassword: (
    id: number,
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }>;
  changeOwnPassword: (
    id: number,
    oldPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }>;
  updateAvatar: (id: number, avatarUrl?: string) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserAccount[]>(fallbackUsers);

  const sessionRaw = useSyncExternalStore(
    subscribeStore,
    getSessionSnapshot,
    getServerNull
  );

  useEffect(() => {
    let active = true;
    let lastJson = "";

    const syncUsers = () => {
      fetch("/api/users", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data?.users) return;
          const nextJson = JSON.stringify(data.users);
          if (nextJson !== lastJson) {
            lastJson = nextJson;
            setUsers(data.users);
          }
        })
        .catch(() => {});
    };

    syncUsers();
    const timer = setInterval(syncUsers, 3000);
    window.addEventListener("focus", syncUsers);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", syncUsers);
    };
  }, []);

  const currentUserId = sessionRaw ? Number(sessionRaw) : null;
  const currentUser = users.find((u) => u.id === currentUserId) ?? null;

  // Auto-logout jika tidak ada aktivitas selama 1 jam
  useEffect(() => {
    if (!currentUserId) return;

    let lastWrite = 0;
    const touchActivity = () => {
      const now = Date.now();
      if (now - lastWrite > 10000) {
        lastWrite = now;
        window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      }
    };

    const checkInactivity = () => {
      const raw = window.localStorage.getItem(LAST_ACTIVITY_KEY);
      if (!raw) {
        window.localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        return;
      }
      const elapsed = Date.now() - Number(raw);
      if (Number.isFinite(elapsed) && elapsed >= INACTIVITY_LIMIT_MS) {
        window.localStorage.removeItem(SESSION_KEY);
        window.localStorage.removeItem(LAST_ACTIVITY_KEY);
        window.dispatchEvent(new Event(STORE_EVENT));
      }
    };

    checkInactivity();
    const events = ["mousedown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((ev) =>
      window.addEventListener(ev, touchActivity, { passive: true })
    );
    window.addEventListener("focus", checkInactivity);
    const interval = setInterval(checkInactivity, 15000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, touchActivity));
      window.removeEventListener("focus", checkInactivity);
      clearInterval(interval);
    };
  }, [currentUserId]);

  const login: UserContextValue["login"] = async (username, password) => {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", username, password }),
    });
    const data = await res.json();
    if (!data.ok || !data.user) {
      return { ok: false, message: data.message || "Gagal login." };
    }
    setUsers((prev) =>
      prev.some((u) => u.id === data.user.id)
        ? prev.map((u) => (u.id === data.user.id ? data.user : u))
        : [...prev, data.user]
    );
    window.localStorage.setItem(SESSION_KEY, String(data.user.id));
    window.localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
    window.dispatchEvent(new Event(STORE_EVENT));
    return { ok: true, message: data.message, slug: data.user.slug };
  };

  const logout = () => {
    window.localStorage.removeItem(SESSION_KEY);
    window.localStorage.removeItem(LAST_ACTIVITY_KEY);
    window.dispatchEvent(new Event(STORE_EVENT));
  };

  const addUser: UserContextValue["addUser"] = async (input) => {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (data.ok && data.user) {
      setUsers((prev) => [...prev, data.user]);
    }
    return { ok: Boolean(data.ok), message: data.message || "Gagal menambah user." };
  };

  const deleteUser = (id: number) => {
    if (id === currentUserId) return;
    setUsers((prev) => prev.filter((u) => u.id !== id));
    fetch(`/api/users?id=${id}`, { method: "DELETE" }).catch(() => {});
  };

  const updateUserRole = (id: number, role: UserRole) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
    fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "role", id, role }),
    }).catch(() => {});
  };

  const resetPassword: UserContextValue["resetPassword"] = async (
    id,
    newPassword
  ) => {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resetPassword", id, newPassword }),
    });
    const data = await res.json();
    if (data.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, password: newPassword.trim() } : u))
      );
    }
    return { ok: Boolean(data.ok), message: data.message || "Gagal reset password." };
  };

  const changeOwnPassword: UserContextValue["changeOwnPassword"] = async (
    id,
    oldPassword,
    newPassword
  ) => {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "changeOwnPassword",
        id,
        oldPassword,
        newPassword,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, password: newPassword.trim() } : u))
      );
    }
    return { ok: Boolean(data.ok), message: data.message || "Gagal mengganti password." };
  };

  const updateAvatar = (id: number, avatarUrl?: string) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, avatarUrl } : u)));
    fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "avatar", id, avatarUrl }),
    }).catch(() => {});
  };

  return (
    <UserContext.Provider
      value={{
        users,
        currentUser,
        login,
        logout,
        addUser,
        deleteUser,
        updateUserRole,
        resetPassword,
        changeOwnPassword,
        updateAvatar,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error("useUser must be used inside UserProvider");
  }
  return ctx;
}
