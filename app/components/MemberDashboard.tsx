"use client";

import Link from "next/link";
import { useTaskStore } from "../context/TaskStoreContext";
import { useUser } from "../context/UserContext";
import { findMemberBySlug } from "../data/team";
import type { SifatPekerjaan } from "./TaskTablePage";
import UserAvatar from "./UserAvatar";

const SIFAT_LIST: { label: SifatPekerjaan; barColor: string; textColor: string }[] = [
  {
    label: "Penting + Mendesak",
    barColor: "from-rose-500 to-pink-500",
    textColor: "text-rose-300",
  },
  {
    label: "Penting + Tidak Mendesak",
    barColor: "from-amber-400 to-orange-500",
    textColor: "text-amber-300",
  },
  {
    label: "Tidak Penting + Mendesak",
    barColor: "from-cyan-400 to-sky-500",
    textColor: "text-cyan-300",
  },
  {
    label: "Tidak Penting + Tidak Mendesak",
    barColor: "from-zinc-400 to-zinc-500",
    textColor: "text-zinc-300",
  },
];

export default function MemberDashboard({ slug }: { slug: string }) {
  const { getTasks } = useTaskStore();
  const { users } = useUser();
  const userAccount = users.find((u) => u.slug === slug);
  const liveMember = userAccount ?? findMemberBySlug(slug);
  const memberName = liveMember?.name ?? slug;
  const memberRole = liveMember?.role ?? "Staf";

  const reqTasks = getTasks(slug, "request");
  const rutTasks = getTasks(slug, "rutin");
  const allTasks = [...reqTasks, ...rutTasks];

  const totalTasks = allTasks.length;
  const totalOpen = allTasks.filter((t) => t.status === "Open").length;
  const totalClosed = allTasks.filter((t) => t.status === "Closed").length;
  const progress =
    totalTasks === 0 ? 0 : Math.round((totalClosed / totalTasks) * 100);
  const workMinutes = reqTasks.reduce((sum, t) => sum + t.workTimeMinutes, 0);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <UserAvatar
            src={userAccount?.avatarUrl}
            alt={memberName}
            sizeClass="h-12 w-12 sm:h-14 sm:w-14"
            iconClass="h-6 w-6 sm:h-7 sm:w-7"
          />
          <div className="min-w-0">
            <span className="mb-2 inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300 sm:px-4">
              {memberRole} • {memberName}
            </span>
            <h1 className="break-words bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-4xl">
              Dashboard — {memberName}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Ringkasan real-time Tugas Request dan Tugas Rutin milik {memberName}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/tim/${slug}/tugas-request`}
            className="rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            Buka Tugas Request
          </Link>
          <Link
            href={`/tim/${slug}/tugas-rutin`}
            className="rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            Buka Tugas Rutin
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Total Tugas
          </p>
          <p className="mt-2 text-3xl font-bold text-white">{totalTasks}</p>
          <p className="mt-1 text-xs text-zinc-400">
            {reqTasks.length} Request • {rutTasks.length} Rutin
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/20 bg-zinc-900/70 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">
            Tugas Open
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-300">{totalOpen}</p>
          <p className="mt-1 text-xs text-zinc-400">Sedang berjalan</p>
        </div>

        <div className="rounded-2xl border border-indigo-400/20 bg-zinc-900/70 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-300">
            Tugas Closed ({progress}%)
          </p>
          <p className="mt-2 text-3xl font-bold text-indigo-300">{totalClosed}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-cyan-400/20 bg-zinc-900/70 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">
            Total Work-Time
          </p>
          <p className="mt-2 text-3xl font-bold text-cyan-300">
            {workMinutes} <span className="text-base font-medium">m</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">Durasi Tugas Request</p>
        </div>
      </div>

      {/* Distribusi Sifat Pekerjaan */}
      <div className="mb-8 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-xl">
        <h2 className="mb-4 text-base font-semibold text-white">
          Distribusi Sifat Pekerjaan ({memberName})
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SIFAT_LIST.map((item) => {
            const count = allTasks.filter((t) => t.sifatPekerjaan === item.label).length;
            const pct =
              totalTasks === 0 ? 0 : Math.round((count / totalTasks) * 100);
            return (
              <div
                key={item.label}
                className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-medium ${item.textColor}`}>
                    {item.label}
                  </span>
                  <span className="font-mono text-xs font-semibold text-white">
                    {count}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${item.barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ringkasan Tugas Request & Tugas Rutin */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Tugas Request ({reqTasks.length})
            </h2>
            <Link
              href={`/tim/${slug}/tugas-request`}
              className="text-xs font-medium text-indigo-300 hover:underline"
            >
              Kelola →
            </Link>
          </div>
          {reqTasks.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada Tugas Request.</p>
          ) : (
            <ul className="space-y-2.5">
              {reqTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-950/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {t.namaTugas}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {t.sifatPekerjaan} • {t.workTimeMinutes} m
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      t.status === "Open"
                        ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-500/30 bg-zinc-700/30 text-zinc-300"
                    }`}
                  >
                    {t.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Tugas Rutin ({rutTasks.length})
            </h2>
            <Link
              href={`/tim/${slug}/tugas-rutin`}
              className="text-xs font-medium text-cyan-300 hover:underline"
            >
              Kelola →
            </Link>
          </div>
          {rutTasks.length === 0 ? (
            <p className="text-xs text-zinc-500">Belum ada Tugas Rutin.</p>
          ) : (
            <ul className="space-y-2.5">
              {rutTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-950/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {t.namaTugas}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {t.sifatPekerjaan} • {t.requestedDate || "-"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      t.status === "Open"
                        ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                        : "border-zinc-500/30 bg-zinc-700/30 text-zinc-300"
                    }`}
                  >
                    {t.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
