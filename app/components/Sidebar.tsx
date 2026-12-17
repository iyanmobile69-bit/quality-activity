"use client";

import {
  Briefcase,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Crown,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Send,
  Settings,
  ShieldCheck,
  UserCircle,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useChat } from "../context/ChatContext";
import { ROLE_OPTIONS, useUser } from "../context/UserContext";
import NotificationBell from "./NotificationBell";
import UserAvatar from "./UserAvatar";

const ROLE_ICONS: Record<string, ReactNode> = {
  Manager: <Crown className="h-3.5 w-3.5" />,
  Supervisor: <ShieldCheck className="h-3.5 w-3.5" />,
  Foreman: <Wrench className="h-3.5 w-3.5" />,
  Staf: <Briefcase className="h-3.5 w-3.5" />,
  PKL: <GraduationCap className="h-3.5 w-3.5" />,
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { users, currentUser, logout } = useUser();
  const { totalUnread } = useChat();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDashboard, setOpenDashboard] = useState<boolean | null>(null);
  const [openForm, setOpenForm] = useState<boolean | null>(null);
  const [openRoles, setOpenRoles] = useState<Record<string, boolean>>({
    Manager: true,
  });
  const [openMembers, setOpenMembers] = useState<Record<string, boolean>>({});
  const [openSettings, setOpenSettings] = useState<boolean | null>(null);

  // Mobile swipe gestures: tarik ke kanan untuk buka sidebar, geser ke kiri untuk tutup
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let ignoreSwipe = false;

    const isInsideHorizontalScrollOrCanvas = (target: EventTarget | null) => {
      let el = target instanceof HTMLElement ? target : null;
      while (el) {
        const tag = el.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
          return true;
        }
        if (el.dataset.noSidebarSwipe === "true") {
          return true;
        }
        const style = window.getComputedStyle(el);
        const overflowX = style.overflowX;
        if (
          (overflowX === "auto" || overflowX === "scroll") &&
          el.scrollWidth > el.clientWidth + 4
        ) {
          return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (window.innerWidth >= 768 || e.touches.length !== 1) return;
      const touch = e.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      ignoreSwipe =
        !mobileOpen &&
        startX > 48 &&
        isInsideHorizontalScrollOrCanvas(e.target);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (window.innerWidth >= 768 || ignoreSwipe || e.changedTouches.length !== 1) {
        return;
      }
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      // Pastikan gerakan dominan horizontal, bukan scroll vertikal
      if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY) * 1.4) {
        return;
      }

      if (!mobileOpen && deltaX > 65) {
        setMobileOpen(true);
      } else if (mobileOpen && deltaX < -55) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [mobileOpen]);

  const teamGroups = ROLE_OPTIONS.map((role) => ({
    role,
    members: users.filter((u) => u.role === role),
  }));

  const toggleRole = (role: string, currentlyOpen: boolean) => {
    setOpenRoles((prev) => ({ ...prev, [role]: !currentlyOpen }));
  };

  const toggleMember = (slug: string, currentlyOpen: boolean) => {
    setOpenMembers((prev) => ({ ...prev, [slug]: !currentlyOpen }));
  };

  const renderTopLink = (
    label: string,
    href: string,
    icon: ReactNode,
    badgeCount?: number
  ) => {
    const isActive = pathname === href;
    return (
      <Link
        href={href}
        onClick={() => setMobileOpen(false)}
        className={`group relative flex items-center justify-between gap-2 overflow-hidden rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
          isActive
            ? "text-white"
            : "text-zinc-300 hover:translate-x-1 hover:text-white"
        }`}
      >
        <span
          className={`absolute inset-0 rounded-xl transition-all duration-200 ${
            isActive
              ? "bg-gradient-to-r from-indigo-500/25 via-purple-500/20 to-cyan-500/20 ring-1 ring-white/15"
              : "bg-white/5 opacity-0 group-hover:opacity-100"
          }`}
        />
        <span className="relative z-10 flex items-center gap-3">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-lg ${
              isActive
                ? "bg-indigo-500/30 text-cyan-300 ring-1 ring-indigo-400/30"
                : "bg-white/5 text-zinc-400 group-hover:text-white"
            }`}
          >
            {icon}
          </span>
          <span>{label}</span>
        </span>
        {badgeCount !== undefined && badgeCount > 0 && (
          <span className="relative z-10 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm shadow-rose-500/50">
            {badgeCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/10 bg-zinc-900/75 px-4 backdrop-blur-xl md:hidden">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Quality Activity"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <span>Quality Activity</span>
        </Link>

        <div className="flex items-center gap-2">
          <NotificationBell onNavigate={() => setMobileOpen(false)} />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle sidebar menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-200 transition hover:bg-white/10"
          >
            <div className="flex w-5 flex-col gap-1.5">
              <span
                className={`h-0.5 w-full rounded-full bg-current transition-all duration-300 ${
                  mobileOpen ? "translate-y-2 rotate-45" : ""
                }`}
              />
              <span
                className={`h-0.5 w-full rounded-full bg-current transition-all duration-300 ${
                  mobileOpen ? "scale-x-0 opacity-0" : ""
                }`}
              />
              <span
                className={`h-0.5 w-full rounded-full bg-current transition-all duration-300 ${
                  mobileOpen ? "-translate-y-2 -rotate-45" : ""
                }`}
              />
            </div>
          </button>
        </div>
      </header>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        aria-label="Sidebar Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-zinc-900/85 p-4 backdrop-blur-2xl transition-transform duration-300 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0 md:bg-zinc-900/65 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand + Notification Bell */}
        <div className="mb-5 flex items-center justify-between gap-2 px-2 pt-1">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="group flex min-w-0 items-center gap-3 text-base font-semibold tracking-tight text-white"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Quality Activity"
              className="h-10 w-10 shrink-0 object-contain transition-transform duration-300 group-hover:scale-110"
            />
            <span className="truncate bg-gradient-to-r from-white to-zinc-300 bg-clip-text text-transparent">
              Quality Activity
            </span>
          </Link>
          <div className="hidden md:block">
            <NotificationBell onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>

        {/* Scrollable Navigation */}
        <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
          <div className="space-y-1">
            {renderTopLink("Home", "/", <Home className="h-3.5 w-3.5" />)}

            {/* 1 Menu Dashboard -> GENERAL (paling atas) + daftar nama -> halaman dashboard masing-masing */}
            {(() => {
              const isDashActive =
                pathname === "/dashboard/general" ||
                pathname.endsWith("/dashboard");
              const isDashOpen = openDashboard ?? isDashActive;
              return (
                <div className="rounded-xl border border-white/5 bg-white/[0.02]">
                  <button
                    type="button"
                    onClick={() => setOpenDashboard(!isDashOpen)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                      isDashActive
                        ? "bg-gradient-to-r from-indigo-500/20 to-cyan-500/15 text-white"
                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/5 text-cyan-300">
                        <LayoutDashboard className="h-3.5 w-3.5" />
                      </span>
                      Dashboard
                    </span>
                    <ChevronRight
                      className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                        isDashOpen ? "rotate-90" : ""
                      }`}
                    />
                  </button>

                  {isDashOpen && (
                    <ul className="max-h-64 space-y-0.5 overflow-y-auto px-2 pb-2 pt-1">
                      <li>
                        <Link
                          href="/dashboard/general"
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold tracking-wide transition ${
                            pathname === "/dashboard/general"
                              ? "bg-gradient-to-r from-indigo-500/30 to-cyan-500/20 text-cyan-300"
                              : "text-indigo-300 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <span>GENERAL</span>
                          <span className="text-[10px] text-zinc-500">All</span>
                        </Link>
                      </li>
                      {users.map((u) => {
                        const dashHref = `/tim/${u.slug}/dashboard`;
                        const active = pathname === dashHref;
                        return (
                          <li key={`dash-${u.id}`}>
                            <Link
                              href={dashHref}
                              onClick={() => setMobileOpen(false)}
                              className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition ${
                                active
                                  ? "bg-gradient-to-r from-indigo-500/30 to-cyan-500/20 font-semibold text-cyan-300"
                                  : "text-zinc-300 hover:bg-white/5 hover:text-white"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <UserAvatar
                                  src={u.avatarUrl}
                                  alt={u.name}
                                  sizeClass="h-5 w-5"
                                  iconClass="h-3 w-3"
                                />
                                <span className="truncate">{u.name}</span>
                              </span>
                              <span className="shrink-0 text-[10px] text-zinc-500">
                                {u.role}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })()}

            {renderTopLink(
              "Kalender Kegiatan",
              "/kalender-kegiatan",
              <CalendarDays className="h-3.5 w-3.5" />
            )}

            {/* Menu Form -> Input Quality Dinas */}
            {(() => {
              const isFormActive = pathname.startsWith("/form");
              const isFormOpen = openForm ?? isFormActive;
              return (
                <div className="rounded-xl border border-white/5 bg-white/[0.02]">
                  <button
                    type="button"
                    onClick={() => setOpenForm(!isFormOpen)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                      isFormActive
                        ? "bg-gradient-to-r from-indigo-500/20 to-cyan-500/15 text-white"
                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/5 text-indigo-300">
                        <ClipboardList className="h-3.5 w-3.5" />
                      </span>
                      Form
                    </span>
                    <ChevronRight
                      className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                        isFormOpen ? "rotate-90" : ""
                      }`}
                    />
                  </button>

                  {isFormOpen && (
                    <ul className="space-y-0.5 px-2 pb-2 pt-1">
                      <li>
                        <Link
                          href="/form/input-quality-dinas"
                          onClick={() => setMobileOpen(false)}
                          className={`block rounded-lg px-3 py-1.5 text-xs transition ${
                            pathname === "/form/input-quality-dinas"
                              ? "bg-gradient-to-r from-indigo-500/30 to-cyan-500/20 font-semibold text-cyan-300"
                              : "text-zinc-300 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          Input Quality Dinas
                        </Link>
                      </li>
                    </ul>
                  )}
                </div>
              );
            })()}

            {currentUser?.role === "Manager" &&
              renderTopLink(
                "Deploy Tracker",
                "/deploy-tracker",
                <Send className="h-3.5 w-3.5" />
              )}
          </div>

          <div className="border-t border-white/10 pt-3">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
              Tim & Tugas
            </p>

            <div className="space-y-1.5">
              {teamGroups.map((group) => {
                const hasActiveMember = group.members.some(
                  (m) =>
                    pathname === `/tim/${m.slug}/tugas-request` ||
                    pathname === `/tim/${m.slug}/tugas-rutin`
                );
                const isRoleOpen = openRoles[group.role] ?? hasActiveMember;

                return (
                  <div
                    key={group.role}
                    className="rounded-xl border border-white/5 bg-white/[0.02]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleRole(group.role, isRoleOpen)}
                      className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-zinc-300 transition hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-indigo-400">
                          {ROLE_ICONS[group.role]}
                        </span>
                        {group.role}
                      </span>
                      <ChevronRight
                        className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                          isRoleOpen ? "rotate-90" : ""
                        }`}
                      />
                    </button>

                    {isRoleOpen && (
                      <ul className="space-y-1 px-2 pb-2">
                        {group.members.map((member) => {
                          const memberBase = `/tim/${member.slug}`;
                          const reqHref = `${memberBase}/tugas-request`;
                          const rutHref = `${memberBase}/tugas-rutin`;
                          const isMemberActive =
                            pathname === reqHref || pathname === rutHref;
                          const isMemberOpen =
                            openMembers[member.slug] ?? isMemberActive;

                          return (
                            <li key={member.slug}>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleMember(member.slug, isMemberOpen)
                                }
                                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition ${
                                  isMemberActive
                                    ? "bg-indigo-500/20 font-medium text-white"
                                    : "text-zinc-300 hover:bg-white/5 hover:text-white"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <UserAvatar
                                    src={member.avatarUrl}
                                    alt={member.name}
                                    sizeClass="h-6 w-6"
                                    iconClass="h-3.5 w-3.5"
                                  />
                                  <span className="truncate">{member.name}</span>
                                </span>
                                <ChevronRight
                                  className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                                    isMemberOpen ? "rotate-90" : ""
                                  }`}
                                />
                              </button>

                              {isMemberOpen && (
                                <ul className="mt-1 ml-3 space-y-0.5 border-l border-white/10 pl-2.5">
                                  <li>
                                    <Link
                                      href={reqHref}
                                      onClick={() => setMobileOpen(false)}
                                      className={`block rounded-lg px-2.5 py-1.5 text-xs transition ${
                                        pathname === reqHref
                                          ? "bg-gradient-to-r from-indigo-500/30 to-cyan-500/20 font-semibold text-cyan-300"
                                          : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                                      }`}
                                    >
                                      Tugas Request
                                    </Link>
                                  </li>
                                  <li>
                                    <Link
                                      href={rutHref}
                                      onClick={() => setMobileOpen(false)}
                                      className={`block rounded-lg px-2.5 py-1.5 text-xs transition ${
                                        pathname === rutHref
                                          ? "bg-gradient-to-r from-indigo-500/30 to-cyan-500/20 font-semibold text-cyan-300"
                                          : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                                      }`}
                                    >
                                      Tugas Rutin
                                    </Link>
                                  </li>
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chat & Profil (di atas menu Settings) */}
          <div className="space-y-1 border-t border-white/10 pt-3">
            {renderTopLink(
              "Chat",
              "/chat",
              <MessageSquare className="h-3.5 w-3.5" />,
              totalUnread
            )}
            {renderTopLink(
              "Profil",
              "/profil",
              <UserCircle className="h-3.5 w-3.5" />
            )}
          </div>

          {/* Settings (di bawah Tim & Tugas, User Management khusus Manager) */}
          {currentUser?.role === "Manager" &&
            (() => {
              const isSettingsActive = pathname === "/user-management";
              const isSettingsOpen = openSettings ?? isSettingsActive;

              return (
                <div className="border-t border-white/10 pt-3">
                  <div className="rounded-xl border border-white/5 bg-white/[0.02]">
                    <button
                      type="button"
                      onClick={() => setOpenSettings(!isSettingsOpen)}
                      className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-zinc-300 transition hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Settings className="h-3.5 w-3.5 text-cyan-400" />
                        Settings
                      </span>
                      <ChevronRight
                        className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                          isSettingsOpen ? "rotate-90" : ""
                        }`}
                      />
                    </button>

                    {isSettingsOpen && (
                      <ul className="space-y-1 px-2 pb-2">
                        <li>
                          <Link
                            href="/user-management"
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                              isSettingsActive
                                ? "bg-gradient-to-r from-indigo-500/30 to-cyan-500/20 text-cyan-300"
                                : "text-zinc-300 hover:bg-white/5 hover:text-white"
                            }`}
                          >
                            <Users className="h-3.5 w-3.5" />
                            <span>User Management</span>
                          </Link>
                        </li>
                      </ul>
                    )}
                  </div>
                </div>
              );
            })()}
        </nav>

        {/* Active User Footer & Logout (paling bawah) */}
        <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
          <Link
            href="/profil"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs transition hover:bg-white/10"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <UserAvatar
                src={currentUser?.avatarUrl}
                alt={currentUser?.name ?? "User"}
                sizeClass="h-7 w-7"
                iconClass="h-4 w-4"
              />
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">
                  {currentUser ? currentUser.name : "Belum Login"}
                </p>
                <p className="text-[11px] text-cyan-400">
                  {currentUser ? currentUser.role : "Klik untuk masuk"}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-zinc-400" />
          </Link>

          <button
            type="button"
            onClick={() => {
              logout();
              setMobileOpen(false);
              router.push("/login");
            }}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-left text-sm font-medium text-rose-300 transition-all duration-200 hover:bg-rose-500/20 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
