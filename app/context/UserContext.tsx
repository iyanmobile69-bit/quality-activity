"use client";

import {
  createContext,
  useContext,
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

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const initialUsers: UserAccount[] = ALL_MEMBERS.map((member, index) => ({
  id: index + 1,
  slug: member.slug,
  name: member.name,
  email: `${member.slug}@iyan-jr.com`,
  role: member.role,
  password: "123456",
}));

const SESSION_KEY = "qa_current_user_id";
const USERS_KEY = "qa_users_v1";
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

function getUsersSnapshot(): string | null {
  return window.localStorage.getItem(USERS_KEY);
}

function getServerNull(): null {
  return null;
}

function parseUsers(raw: string | null): UserAccount[] {
  if (!raw) return initialUsers;
  try {
    const parsed = JSON.parse(raw) as UserAccount[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : initialUsers;
  } catch {
    return initialUsers;
  }
}

interface UserContextValue {
  users: UserAccount[];
  currentUser: UserAccount | null;
  login: (username: string, password: string) => {
    ok: boolean;
    message: string;
    slug?: string;
  };
  logout: () => void;
  addUser: (input: {
    name: string;
    email: string;
    role: UserRole;
    password: string;
  }) => { ok: boolean; message: string };
  deleteUser: (id: number) => void;
  updateUserRole: (id: number, role: UserRole) => void;
  resetPassword: (id: number, newPassword: string) => {
    ok: boolean;
    message: string;
  };
  changeOwnPassword: (
    id: number,
    oldPassword: string,
    newPassword: string
  ) => { ok: boolean; message: string };
  updateAvatar: (id: number, avatarUrl?: string) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const sessionRaw = useSyncExternalStore(
    subscribeStore,
    getSessionSnapshot,
    getServerNull
  );
  const usersRaw = useSyncExternalStore(
    subscribeStore,
    getUsersSnapshot,
    getServerNull
  );

  const users = parseUsers(usersRaw);
  const currentUserId = sessionRaw ? Number(sessionRaw) : null;
  const currentUser = users.find((u) => u.id === currentUserId) ?? null;

  const persistUsers = (nextUsers: UserAccount[]) => {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(nextUsers));
    window.dispatchEvent(new Event(STORE_EVENT));
  };

  const login = (username: string, password: string) => {
    const exactInput = username.trim();
    if (password.length < 6) {
      return { ok: false, message: "Password minimal 6 karakter." };
    }
    const userByName = users.find(
      (u) => u.name === exactInput || u.email === exactInput
    );
    if (!userByName) {
      return { ok: false, message: "Username tidak ditemukan." };
    }
    if (userByName.password !== password) {
      return { ok: false, message: "Password salah, silahkan coba lagi." };
    }
    window.localStorage.setItem(SESSION_KEY, String(userByName.id));
    window.dispatchEvent(new Event(STORE_EVENT));
    return {
      ok: true,
      message: `Berhasil masuk sebagai ${userByName.name} (${userByName.role}).`,
      slug: userByName.slug,
    };
  };

  const logout = () => {
    window.localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event(STORE_EVENT));
  };

  const addUser = (input: {
    name: string;
    email: string;
    role: UserRole;
    password: string;
  }) => {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    if (!name || !email) {
      return { ok: false, message: "Nama dan email wajib diisi." };
    }
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return { ok: false, message: "Email sudah terdaftar." };
    }
    const baseSlug = toSlug(name) || `user-${Date.now()}`;
    const slug = users.some((u) => u.slug === baseSlug)
      ? `${baseSlug}-${Date.now()}`
      : baseSlug;

    const pwd = input.password.trim() || "123456";
    if (pwd.length < 6) {
      return { ok: false, message: "Password minimal 6 karakter." };
    }

    const newUser: UserAccount = {
      id: Date.now(),
      slug,
      name,
      email,
      role: input.role,
      password: pwd,
    };
    persistUsers([...users, newUser]);
    return { ok: true, message: `User ${name} berhasil ditambahkan.` };
  };

  const deleteUser = (id: number) => {
    if (id === currentUserId) return;
    persistUsers(users.filter((u) => u.id !== id));
  };

  const updateUserRole = (id: number, role: UserRole) => {
    persistUsers(users.map((u) => (u.id === id ? { ...u, role } : u)));
  };

  const resetPassword = (id: number, newPassword: string) => {
    const trimmed = newPassword.trim();
    if (trimmed.length < 6) {
      return { ok: false, message: "Password minimal 6 karakter." };
    }
    persistUsers(
      users.map((u) => (u.id === id ? { ...u, password: trimmed } : u))
    );
    return { ok: true, message: "Password berhasil direset." };
  };

  const changeOwnPassword = (
    id: number,
    oldPassword: string,
    newPassword: string
  ) => {
    const user = users.find((u) => u.id === id);
    if (!user) {
      return { ok: false, message: "User tidak ditemukan." };
    }
    if (user.password !== oldPassword) {
      return { ok: false, message: "Password sebelumnya salah." };
    }
    const trimmed = newPassword.trim();
    if (trimmed.length < 6) {
      return { ok: false, message: "Password baru minimal 6 karakter." };
    }
    persistUsers(
      users.map((u) => (u.id === id ? { ...u, password: trimmed } : u))
    );
    return { ok: true, message: "Password berhasil diganti." };
  };

  const updateAvatar = (id: number, avatarUrl?: string) => {
    persistUsers(users.map((u) => (u.id === id ? { ...u, avatarUrl } : u)));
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
