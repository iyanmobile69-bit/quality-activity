"use client";

import { AlertTriangle, BarChart3, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import UserAvatar from "../../components/UserAvatar";
import { useTaskStore } from "../../context/TaskStoreContext";
import { useUser } from "../../context/UserContext";

function getLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function daysBetween(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.floor((toUtc - fromUtc) / 86400000);
}

export default function GeneralDashboardPage() {
  const { users } = useUser();
  const { getTasks } = useTaskStore();
  const [todayIso, setTodayIso] = useState("2026-12-17");
  const [paretoMode, setParetoMode] = useState<"total" | "open">("total");

  useEffect(() => {
    const id = setTimeout(() => {
      setTodayIso(getLocalIsoDate(new Date()));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Hitung statistik seluruh tugas
  const perUserStats = users.map((u) => {
    const req = getTasks(u.slug, "request");
    const rut = getTasks(u.slug, "rutin");
    const all = [...req, ...rut];
    const open = all.filter((t) => t.status === "Open").length;
    const closed = all.filter((t) => t.status === "Closed").length;
    return {
      user: u,
      req,
      rut,
      all,
      total: all.length,
      open,
      closed,
    };
  });

  const allTasks = perUserStats.flatMap((s) => s.all);
  const totalTasks = allTasks.length;
  const totalClosed = allTasks.filter((t) => t.status === "Closed").length;
  const totalOpen = allTasks.filter((t) => t.status === "Open").length;
  const closedPercent =
    totalTasks === 0 ? 0 : Math.round((totalClosed / totalTasks) * 100);
  const openPercent =
    totalTasks === 0 ? 0 : Math.round((totalOpen / totalTasks) * 100);

  // Data Pareto (diurutkan dari tertinggi di ujung kiri ke terendah di kanan)
  const paretoItems = [...perUserStats]
    .map((s) => ({
      ...s,
      value: paretoMode === "total" ? s.total : s.open,
    }))
    .sort((a, b) => b.value - a.value);

  const maxParetoValue = Math.max(1, ...paretoItems.map((i) => i.value));
  const sumParetoValue = paretoItems.reduce((acc, i) => acc + i.value, 0);

  const paretoWithCum = paretoItems.reduce<
    Array<(typeof paretoItems)[number] & { cumPct: number }>
  >((acc, item) => {
    const prevSum = acc.reduce((s, x) => s + x.value, 0);
    const nextSum = prevSum + item.value;
    const cumPct =
      sumParetoValue === 0 ? 0 : Math.round((nextSum / sumParetoValue) * 100);
    acc.push({ ...item, cumPct });
    return acc;
  }, []);

  // Daftar pekerjaan yang sudah lewat deadline (status Open & deadlineDate < todayIso)
  const overdueTasks = perUserStats
    .flatMap((s) =>
      s.req
        .filter(
          (t) =>
            t.status === "Open" &&
            Boolean(t.deadlineDate) &&
            t.deadlineDate < todayIso
        )
        .map((t) => ({
          id: `${s.user.slug}-${t.id}`,
          user: s.user,
          task: t,
          overdueDays: daysBetween(t.deadlineDate, todayIso),
        }))
    )
    .sort((a, b) => b.overdueDays - a.overdueDays);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-medium text-indigo-300">
          Dashboard General
        </span>
        <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
          Dashboard General Tim
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Ringkasan persentase penyelesaian tugas, grafik pareto beban kerja, dan daftar tugas melewati deadline.
        </p>
      </div>

      {/* 1. Persentase Tugas Closed & Tugas Open per Total Tugas */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-indigo-400/30 bg-zinc-900/75 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-300">
              Tugas Closed / Total
            </p>
            <CheckCircle2 className="h-5 w-5 shrink-0 text-indigo-300" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-white">
              {closedPercent}%
            </span>
            <span className="text-xs text-zinc-400">
              ({totalClosed}/{totalTasks})
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${closedPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-400/30 bg-zinc-900/75 p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-300">
              Tugas Open / Total
            </p>
            <AlertTriangle className="h-5 w-5 shrink-0 text-emerald-300" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold text-emerald-300">
              {openPercent}%
            </span>
            <span className="text-xs text-zinc-400">
              ({totalOpen}/{totalTasks})
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${openPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            Total Tugas
          </p>
          <p className="mt-2 text-3xl font-bold text-white">{totalTasks}</p>
          <p className="mt-1 text-xs text-zinc-400">
            Dari {users.length} anggota tim
          </p>
        </div>

        <div className="rounded-2xl border border-rose-400/25 bg-zinc-900/75 p-5 backdrop-blur-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-rose-300">
            Lewat Deadline
          </p>
          <p className="mt-2 text-3xl font-bold text-rose-300">
            {overdueTasks.length}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Tugas Open terlambat
          </p>
        </div>
      </div>

      {/* 2. Dashboard Summary Pareto Bar Chart (Tertinggi di Ujung Kiri) */}
      <div className="mb-8 rounded-2xl border border-white/10 bg-zinc-900/75 p-5 backdrop-blur-xl sm:p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-white">
                Pareto Beban Tugas per Karyawan
              </h2>
              <p className="text-xs text-zinc-400">
                Diurutkan dari jumlah tertinggi di ujung kiri beserta persentase kumulatif.
              </p>
            </div>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setParetoMode("total")}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                paretoMode === "total"
                  ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white"
                  : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              Total Tugas
            </button>
            <button
              type="button"
              onClick={() => setParetoMode("open")}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                paretoMode === "open"
                  ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white"
                  : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              Tugas Open
            </button>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-[640px] items-end gap-3 pt-4">
            {paretoWithCum.map((item, idx) => {
              const heightPct = Math.max(
                8,
                Math.round((item.value / maxParetoValue) * 100)
              );
              return (
                <Link
                  key={item.user.id}
                  href={`/tim/${item.user.slug}/dashboard`}
                  className="group flex flex-1 min-w-[56px] flex-col items-center"
                >
                  <span className="mb-1 text-[10px] font-mono text-cyan-300">
                    {item.cumPct}%
                  </span>
                  <span className="mb-1.5 text-xs font-bold text-white">
                    {item.value}
                  </span>
                  <div className="flex h-44 w-full items-end justify-center rounded-xl bg-white/[0.03] px-1.5 pb-1">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 group-hover:brightness-110 ${
                        idx === 0
                          ? "bg-gradient-to-t from-rose-500 via-purple-500 to-indigo-400"
                          : idx < 3
                          ? "bg-gradient-to-t from-indigo-600 to-cyan-400"
                          : "bg-gradient-to-t from-zinc-600 to-zinc-400"
                      }`}
                      style={{
                        height: item.value === 0 ? "4px" : `${heightPct}%`,
                      }}
                    />
                  </div>
                  <div className="mt-2 flex flex-col items-center text-center">
                    <span className="max-w-[72px] truncate text-[11px] font-medium text-zinc-200 group-hover:text-cyan-300">
                      {item.user.name}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {item.user.role}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Tabel Pekerjaan Lewat Deadline (Paling Bawah) */}
      <div className="rounded-2xl border border-rose-400/20 bg-zinc-900/75 p-5 backdrop-blur-xl sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-white">
                Pekerjaan Melewati Deadline ({overdueTasks.length})
              </h2>
              <p className="text-xs text-zinc-400">
                Daftar tugas berstatus Open yang sudah melewati tanggal deadline per hari ini ({todayIso}).
              </p>
            </div>
          </div>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="space-y-3 md:hidden">
          {overdueTasks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-zinc-500">
              Tidak ada pekerjaan yang melewati deadline.
            </p>
          ) : (
            overdueTasks.map((item) => (
              <div
                key={`mob-${item.id}`}
                className="rounded-xl border border-white/10 bg-zinc-950/60 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/tim/${item.user.slug}/tugas-request`}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <UserAvatar
                      src={item.user.avatarUrl}
                      alt={item.user.name}
                      sizeClass="h-7 w-7"
                      iconClass="h-3.5 w-3.5"
                    />
                    <span className="truncate text-sm font-semibold text-white">
                      {item.user.name}
                    </span>
                  </Link>
                  <span className="inline-block whitespace-nowrap rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                    Lewat {item.overdueDays} hari
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-zinc-200">
                  {item.task.namaTugas}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  Deadline: <span className="font-mono">{item.task.deadlineDate}</span> •{" "}
                  {item.task.sifatPekerjaan}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View (md+) */}
        <div className="hidden overflow-hidden rounded-xl border border-white/10 md:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  <th className="whitespace-nowrap px-4 py-3">Nama</th>
                  <th className="whitespace-nowrap px-4 py-3">Jabatan</th>
                  <th className="whitespace-nowrap px-4 py-3">Nama Tugas</th>
                  <th className="whitespace-nowrap px-4 py-3">Sifat Pekerjaan</th>
                  <th className="whitespace-nowrap px-4 py-3">Deadline Date</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">
                    Lewat Deadline
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {overdueTasks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-zinc-500"
                    >
                      Tidak ada pekerjaan yang melewati deadline.
                    </td>
                  </tr>
                ) : (
                  overdueTasks.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-white/[0.04]"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <Link
                          href={`/tim/${item.user.slug}/tugas-request`}
                          className="flex items-center gap-2.5 font-medium text-white hover:text-cyan-300"
                        >
                          <UserAvatar
                            src={item.user.avatarUrl}
                            alt={item.user.name}
                            sizeClass="h-7 w-7"
                            iconClass="h-3.5 w-3.5"
                          />
                          <span>{item.user.name}</span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-block whitespace-nowrap rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-300">
                          {item.user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-zinc-100">
                        {item.task.namaTugas}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-zinc-300">
                        {item.task.sifatPekerjaan}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-300">
                        {item.task.deadlineDate}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className="inline-block whitespace-nowrap rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                          Lewat {item.overdueDays} hari
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
