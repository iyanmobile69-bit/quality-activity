"use client";

import Link from "next/link";
import { useState } from "react";
import { useTaskStore } from "../context/TaskStoreContext";
import { useUser } from "../context/UserContext";

export default function DeployTrackerPage() {
  const { currentUser } = useUser();
  const { deployLogs } = useTaskStore();
  const [typeFilter, setTypeFilter] = useState<"all" | "request" | "rutin">("all");

  if (currentUser?.role !== "Manager") {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <div className="rounded-3xl border border-rose-400/25 bg-zinc-900/75 p-8 backdrop-blur-xl">
          <span className="mb-3 inline-block rounded-full border border-rose-400/30 bg-rose-500/15 px-4 py-1 text-xs font-medium text-rose-300">
            Akses Terbatas
          </span>
          <h1 className="text-2xl font-bold text-white">
            Hanya untuk Jabatan Manager
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Halaman Deploy Tracker hanya dapat dilihat oleh pengguna dengan
            jabatan <span className="font-semibold text-zinc-200">Manager</span>.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Ganti Akun di Login
          </Link>
        </div>
      </section>
    );
  }

  const filteredLogs =
    typeFilter === "all"
      ? deployLogs
      : deployLogs.filter((l) => l.taskType === typeFilter);

  const reqCount = deployLogs.filter((l) => l.taskType === "request").length;
  const rutCount = deployLogs.filter((l) => l.taskType === "rutin").length;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-medium text-indigo-300">
            Khusus Manager
          </span>
          <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Deploy Tracker
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Pantau riwayat seluruh tugas yang dioper (deploy) antar anggota tim.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "all", label: `Semua (${deployLogs.length})` },
              { key: "request", label: `Tugas Request (${reqCount})` },
              { key: "rutin", label: `Tugas Rutin (${rutCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTypeFilter(tab.key)}
              className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                typeFilter === tab.key
                  ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white"
                  : "border border-white/10 bg-zinc-900/70 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Card View (< md) */}
      <div className="space-y-3 md:hidden">
        {filteredLogs.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/70 px-4 py-10 text-center text-sm text-zinc-500 backdrop-blur-xl">
            Belum ada riwayat deploy tugas.
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={`mob-${log.id}`}
              className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 backdrop-blur-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-block whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    log.taskType === "request"
                      ? "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
                      : "border-cyan-400/30 bg-cyan-500/15 text-cyan-300"
                  }`}
                >
                  {log.taskType === "request" ? "Tugas Request" : "Tugas Rutin"}
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  {log.deployedAt}
                </span>
              </div>

              <p className="mt-2.5 text-sm font-semibold text-white">
                {log.taskTitle}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-2.5 text-xs">
                <div>
                  <p className="text-[11px] text-zinc-500">Dari</p>
                  <p className="font-medium text-zinc-200">
                    {log.fromName}{" "}
                    <span className="text-zinc-500">({log.fromRole})</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500">Dioper Ke</p>
                  <p className="font-medium text-cyan-300">
                    {log.toName}{" "}
                    <span className="text-zinc-400">({log.toRole})</span>
                  </p>
                </div>
              </div>

              <p className="mt-2 text-[11px] text-zinc-400">
                Dideploy oleh:{" "}
                <span className="text-zinc-200">
                  {log.deployedByName} ({log.deployedByRole})
                </span>
              </p>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View (md+) */}
      <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/70 backdrop-blur-xl md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <th className="whitespace-nowrap px-4 py-3.5">Waktu Deploy</th>
                <th className="whitespace-nowrap px-4 py-3.5">Nama Tugas</th>
                <th className="whitespace-nowrap px-4 py-3.5">Jenis Tugas</th>
                <th className="whitespace-nowrap px-4 py-3.5">Dari</th>
                <th className="whitespace-nowrap px-4 py-3.5">Dioper Ke</th>
                <th className="whitespace-nowrap px-4 py-3.5">Dideploy Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-zinc-500"
                  >
                    Belum ada riwayat deploy tugas.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-zinc-400">
                      {log.deployedAt}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-white">
                      {log.taskTitle}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-block whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          log.taskType === "request"
                            ? "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
                            : "border-cyan-400/30 bg-cyan-500/15 text-cyan-300"
                        }`}
                      >
                        {log.taskType === "request"
                          ? "Tugas Request"
                          : "Tugas Rutin"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-zinc-300">
                      {log.fromName}{" "}
                      <span className="text-xs text-zinc-500">
                        ({log.fromRole})
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-cyan-300">
                      {log.toName}{" "}
                      <span className="text-xs font-normal text-zinc-400">
                        ({log.toRole})
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-zinc-300">
                      {log.deployedByName}{" "}
                      <span className="text-xs text-zinc-500">
                        ({log.deployedByRole})
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
