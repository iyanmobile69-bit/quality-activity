"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useTaskStore } from "../context/TaskStoreContext";
import { useUser } from "../context/UserContext";
import ActionMenu from "./ActionMenu";

export type TaskStatus = "Open" | "Closed";

export type SifatPekerjaan =
  | "Penting + Mendesak"
  | "Penting + Tidak Mendesak"
  | "Tidak Penting + Mendesak"
  | "Tidak Penting + Tidak Mendesak";

export type RequesterOption =
  | "Akrimni"
  | "Angga"
  | "Talahudin"
  | "Edi S"
  | "Dendi N"
  | "Other";

export interface TaskRow {
  id: number;
  status: TaskStatus;
  namaTugas: string;
  sifatPekerjaan: SifatPekerjaan;
  requester: RequesterOption;
  requestedDate: string;
  deadlineDate: string;
  workTimeMinutes: number;
  actualAchievedDate: string;
}

const SIFAT_OPTIONS: SifatPekerjaan[] = [
  "Penting + Mendesak",
  "Penting + Tidak Mendesak",
  "Tidak Penting + Mendesak",
  "Tidak Penting + Tidak Mendesak",
];

const REQUESTER_OPTIONS: RequesterOption[] = [
  "Akrimni",
  "Angga",
  "Talahudin",
  "Edi S",
  "Dendi N",
  "Other",
];

const SIFAT_BADGE: Record<SifatPekerjaan, string> = {
  "Penting + Mendesak": "border-rose-400/30 bg-rose-500/15 text-rose-300",
  "Penting + Tidak Mendesak": "border-amber-400/30 bg-amber-500/15 text-amber-300",
  "Tidak Penting + Mendesak": "border-cyan-400/30 bg-cyan-500/15 text-cyan-300",
  "Tidak Penting + Tidak Mendesak": "border-zinc-500/30 bg-zinc-500/15 text-zinc-300",
};

interface TaskTablePageProps {
  badgeLabel: string;
  title: string;
  subtitle: string;
  defaultRequester?: RequesterOption;
  mode?: "request" | "rutin";
  memberSlug?: string;
  initialRows: TaskRow[];
}

export default function TaskTablePage({
  badgeLabel,
  title,
  subtitle,
  defaultRequester = "Akrimni",
  mode = "request",
  memberSlug,
  initialRows,
}: TaskTablePageProps) {
  const isRutin = mode === "rutin";
  const store = useTaskStore();
  const { users, currentUser } = useUser();
  const [localRows, setLocalRows] = useState<TaskRow[]>(initialRows);
  const [deployTargets, setDeployTargets] = useState<Record<number, string>>({});
  const [deployNotice, setDeployNotice] = useState<{
    text: string;
    href: string;
    targetName: string;
  } | null>(null);
  const [pendingDeployRow, setPendingDeployRow] = useState<TaskRow | null>(null);

  const currentOwner = users.find((u) => u.slug === memberSlug);
  const canAddTask =
    !memberSlug ||
    (Boolean(currentUser) &&
      (currentUser?.slug === memberSlug ||
        currentUser?.role === "Manager" ||
        currentOwner?.role === "PKL"));
  const canDeploy =
    Boolean(memberSlug) && Boolean(currentUser) && currentUser?.role !== "PKL";
  const canDeleteTask =
    !memberSlug ||
    (Boolean(currentUser) &&
      (currentUser?.slug === memberSlug || currentUser?.role === "Manager"));
  const canEditTask =
    !memberSlug ||
    (Boolean(currentUser) &&
      (currentUser?.slug === memberSlug ||
        currentUser?.role === "Manager" ||
        currentUser?.role === "Supervisor" ||
        currentUser?.role === "Foreman"));
  const availableTargets = users.filter((u) => u.slug !== memberSlug);

  const rows = memberSlug ? store.getTasks(memberSlug, mode) : localRows;
  const setRows = (updater: (prev: TaskRow[]) => TaskRow[]) => {
    if (memberSlug) {
      store.setTasks(memberSlug, mode, updater);
    } else {
      setLocalRows(updater);
    }
  };

  const [filterStatus, setFilterStatus] = useState<"All" | TaskStatus>("All");

  // Form states (cukup Nama Tugas & Sifat Pekerjaan)
  const [namaTugas, setNamaTugas] = useState("");
  const [sifatPekerjaan, setSifatPekerjaan] = useState<SifatPekerjaan>("Penting + Mendesak");

  const handleAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = namaTugas.trim();
    if (!trimmed) return;

    const newRow: TaskRow = {
      id: Date.now(),
      status: "Open",
      namaTugas: trimmed,
      sifatPekerjaan,
      requester: defaultRequester,
      requestedDate: isRutin ? "Setiap Hari" : new Date().toISOString().slice(0, 10),
      deadlineDate: "",
      workTimeMinutes: 0,
      actualAchievedDate: "",
    };

    setRows((prev) => [newRow, ...prev]);
    setNamaTugas("");
  };

  const updateRow = <K extends keyof TaskRow>(
    id: number,
    field: K,
    value: TaskRow[K]
  ) => {
    if (!canEditTask) return;
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const updated = { ...row, [field]: value };
        if (
          field === "status" &&
          value === "Closed" &&
          !row.actualAchievedDate
        ) {
          updated.actualAchievedDate = new Date().toISOString().slice(0, 10);
        }
        return updated;
      })
    );
  };

  const deleteRow = (id: number) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleDeploy = (row: TaskRow) => {
    if (!canDeploy || !memberSlug || !currentUser || !currentOwner) return;
    const targetSlug =
      deployTargets[row.id] ?? availableTargets[0]?.slug ?? "";
    const targetUser = users.find((u) => u.slug === targetSlug);
    if (!targetUser) return;

    store.deployTask({
      taskId: row.id,
      type: mode,
      fromSlug: memberSlug,
      fromName: currentOwner.name,
      fromRole: currentOwner.role,
      toSlug: targetUser.slug,
      toName: targetUser.name,
      toRole: targetUser.role,
      deployedByName: currentUser.name,
      deployedByRole: currentUser.role,
    });
    setDeployNotice({
      text: `Tugas "${row.namaTugas}" telah dipindahkan ke ${targetUser.name} (${targetUser.role}).`,
      href: `/tim/${targetUser.slug}/${mode === "rutin" ? "tugas-rutin" : "tugas-request"}`,
      targetName: targetUser.name,
    });
  };

  const filteredRows =
    filterStatus === "All" ? rows : rows.filter((r) => r.status === filterStatus);

  const openCount = rows.filter((r) => r.status === "Open").length;
  const closedCount = rows.filter((r) => r.status === "Closed").length;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-medium text-indigo-300">
            {badgeLabel}
          </span>
          <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">{subtitle}</p>
        </div>

        {/* Summary & Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Open", "Closed"] as const).map((tab) => {
            const count =
              tab === "All" ? rows.length : tab === "Open" ? openCount : closedCount;
            const active = filterStatus === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterStatus(tab)}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/25"
                    : "border border-white/10 bg-zinc-900/70 text-zinc-300 hover:bg-white/10"
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Input Tugas (hanya pemilik, Manager, atau target berjabatan PKL) */}
      {canAddTask ? (
        <form
          onSubmit={handleAdd}
          className="mb-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-zinc-900/75 p-4 backdrop-blur-xl sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Nama Tugas
            </label>
            <input
              type="text"
              required
              value={namaTugas}
              onChange={(e) => setNamaTugas(e.target.value)}
              placeholder="Masukkan nama tugas..."
              className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
            />
          </div>

          <div className="sm:w-64">
            <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Sifat Pekerjaan
            </label>
            <select
              value={sifatPekerjaan}
              onChange={(e) => setSifatPekerjaan(e.target.value as SifatPekerjaan)}
              className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400/70"
            >
              {SIFAT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
          >
            + Tambah Tugas
          </button>
        </form>
      ) : (
        <div className="mb-6 rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-3 text-xs text-zinc-400 backdrop-blur-xl">
          {currentUser
            ? `Anda (${currentUser.name} • ${currentUser.role}) tidak dapat menambahkan tugas untuk ${
                currentOwner?.name ?? "orang lain"
              }. Hanya Manager yang dapat menambahkan tugas ke orang lain, atau Anda dapat menambahkan tugas ke anggota PKL.`
            : "Silakan login terlebih dahulu untuk menambahkan tugas."}
        </div>
      )}

      {/* Info Read-Only jika tidak memiliki hak edit tugas orang lain */}
      {memberSlug && currentUser && !canEditTask && (
        <div className="mb-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          Mode lihat saja: Anda tidak dapat mengedit tugas milik{" "}
          <span className="font-semibold text-white">
            {currentOwner?.name ?? memberSlug}
          </span>{" "}
          (hanya pemilik tugas, Manager, Supervisor, atau Foreman yang dapat mengedit).
        </div>
      )}

      {/* Notifikasi Deploy */}
      {deployNotice && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-200">
          <div className="flex flex-wrap items-center gap-2">
            <span>{deployNotice.text}</span>
            <Link
              href={deployNotice.href}
              className="font-semibold text-cyan-300 underline hover:text-white"
            >
              Lihat tugas {deployNotice.targetName} →
            </Link>
          </div>
          <button
            type="button"
            onClick={() => setDeployNotice(null)}
            className="cursor-pointer text-cyan-300 hover:text-white"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Tabel Tugas */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/70 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                <th className="whitespace-nowrap px-4 py-3.5">Nama Tugas</th>
                <th className="whitespace-nowrap px-4 py-3.5">Sifat Pekerjaan</th>
                <th className="whitespace-nowrap px-4 py-3.5">Requester</th>
                <th className="whitespace-nowrap px-4 py-3.5">
                  {isRutin ? "Waktu Pekerjaan" : "Requested Date"}
                </th>
                {!isRutin && (
                  <>
                    <th className="whitespace-nowrap px-4 py-3.5">Deadline Date</th>
                    <th className="whitespace-nowrap px-4 py-3.5 text-right">Work-Time (m)</th>
                    <th className="whitespace-nowrap px-4 py-3.5">Actual Achieved Date</th>
                  </>
                )}
                {memberSlug && (
                  <th className="whitespace-nowrap px-4 py-3.5">Deploy Tugas</th>
                )}
                <th className="whitespace-nowrap px-4 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      (isRutin ? 6 : 9) + (memberSlug ? 1 : 0)
                    }
                    className="px-4 py-10 text-center text-sm text-zinc-500"
                  >
                    Belum ada data tugas untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="px-3 py-3">
                      <select
                        value={row.status}
                        disabled={!canEditTask}
                        onChange={(e) =>
                          updateRow(row.id, "status", e.target.value as TaskStatus)
                        }
                        aria-label={`Status untuk ${row.namaTugas}`}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none transition disabled:cursor-not-allowed disabled:opacity-75 ${
                          canEditTask ? "cursor-pointer" : ""
                        } ${
                          row.status === "Open"
                            ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                            : "border-zinc-500/30 bg-zinc-700/30 text-zinc-300"
                        }`}
                      >
                        <option value="Open" className="bg-zinc-900 text-emerald-300">
                          Open
                        </option>
                        <option value="Closed" className="bg-zinc-900 text-zinc-300">
                          Closed
                        </option>
                      </select>
                    </td>
                    <td className="px-3 py-3 font-medium text-zinc-100">
                      <input
                        type="text"
                        value={row.namaTugas}
                        disabled={!canEditTask}
                        onChange={(e) =>
                          updateRow(row.id, "namaTugas", e.target.value)
                        }
                        aria-label="Nama Tugas"
                        className="w-full min-w-[160px] rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm text-zinc-100 outline-none transition focus:border-white/15 focus:bg-zinc-950/70 disabled:cursor-not-allowed disabled:opacity-80"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={row.sifatPekerjaan}
                        disabled={!canEditTask}
                        onChange={(e) =>
                          updateRow(
                            row.id,
                            "sifatPekerjaan",
                            e.target.value as SifatPekerjaan
                          )
                        }
                        aria-label={`Sifat Pekerjaan untuk ${row.namaTugas}`}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium outline-none transition disabled:cursor-not-allowed disabled:opacity-75 ${
                          canEditTask ? "cursor-pointer" : ""
                        } ${
                          SIFAT_BADGE[row.sifatPekerjaan]
                        }`}
                      >
                        {SIFAT_OPTIONS.map((opt) => (
                          <option
                            key={opt}
                            value={opt}
                            className="bg-zinc-900 text-zinc-100"
                          >
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={row.requester}
                        disabled={!canEditTask}
                        onChange={(e) =>
                          updateRow(
                            row.id,
                            "requester",
                            e.target.value as RequesterOption
                          )
                        }
                        aria-label={`Requester untuk ${row.namaTugas}`}
                        className={`rounded-lg border border-white/10 bg-zinc-950/70 px-2.5 py-1.5 text-xs text-zinc-200 outline-none transition focus:border-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-75 ${
                          canEditTask ? "cursor-pointer" : ""
                        }`}
                      >
                        {REQUESTER_OPTIONS.map((req) => (
                          <option key={req} value={req} className="bg-zinc-900">
                            {req}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      {isRutin ? (
                        <input
                          type="text"
                          value={row.requestedDate}
                          disabled={!canEditTask}
                          onChange={(e) =>
                            updateRow(row.id, "requestedDate", e.target.value)
                          }
                          placeholder="Contoh: Setiap Hari 08:00"
                          aria-label={`Waktu Pekerjaan untuk ${row.namaTugas}`}
                          className="w-full min-w-[150px] rounded-lg border border-white/10 bg-zinc-950/70 px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none focus:border-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-75"
                        />
                      ) : (
                        <input
                          type="date"
                          value={row.requestedDate}
                          disabled={!canEditTask}
                          onChange={(e) =>
                            updateRow(row.id, "requestedDate", e.target.value)
                          }
                          aria-label={`Requested Date untuk ${row.namaTugas}`}
                          className={`rounded-lg border border-white/10 bg-zinc-950/70 px-2 py-1.5 font-mono text-xs text-zinc-200 outline-none focus:border-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-75 ${
                            canEditTask ? "cursor-pointer" : ""
                          }`}
                        />
                      )}
                    </td>
                    {!isRutin && (
                      <>
                        <td className="px-3 py-3">
                          <input
                            type="date"
                            value={row.deadlineDate}
                            disabled={!canEditTask}
                            onChange={(e) =>
                              updateRow(row.id, "deadlineDate", e.target.value)
                            }
                            aria-label={`Deadline Date untuk ${row.namaTugas}`}
                            className={`rounded-lg border border-white/10 bg-zinc-950/70 px-2 py-1.5 font-mono text-xs text-zinc-200 outline-none focus:border-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-75 ${
                              canEditTask ? "cursor-pointer" : ""
                            }`}
                          />
                        </td>
                        <td className="px-3 py-3 text-right">
                          <input
                            type="number"
                            min={0}
                            value={row.workTimeMinutes}
                            disabled={!canEditTask}
                            onChange={(e) =>
                              updateRow(
                                row.id,
                                "workTimeMinutes",
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            aria-label={`Work-Time untuk ${row.namaTugas}`}
                            className="w-20 rounded-lg border border-white/10 bg-zinc-950/70 px-2 py-1.5 text-right font-mono text-xs text-cyan-300 outline-none focus:border-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-75"
                          />
                        </td>
                        <td className="px-3 py-3">
                          <input
                            type="date"
                            value={row.actualAchievedDate}
                            disabled={!canEditTask}
                            onChange={(e) =>
                              updateRow(row.id, "actualAchievedDate", e.target.value)
                            }
                            aria-label={`Actual Achieved Date untuk ${row.namaTugas}`}
                            className={`rounded-lg border border-white/10 bg-zinc-950/70 px-2 py-1.5 font-mono text-xs text-zinc-200 outline-none focus:border-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-75 ${
                              canEditTask ? "cursor-pointer" : ""
                            }`}
                          />
                        </td>
                      </>
                    )}
                    {memberSlug && (
                      <td className="px-3 py-3 whitespace-nowrap">
                        {canDeploy ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={
                                deployTargets[row.id] ??
                                availableTargets[0]?.slug ??
                                ""
                              }
                              onChange={(e) =>
                                setDeployTargets((prev) => ({
                                  ...prev,
                                  [row.id]: e.target.value,
                                }))
                              }
                              aria-label={`Deploy tugas ${row.namaTugas} ke`}
                              className="max-w-[130px] cursor-pointer rounded-lg border border-white/10 bg-zinc-950/75 px-2 py-1.5 text-xs text-zinc-200 outline-none focus:border-indigo-400/70"
                            >
                              {availableTargets.map((target) => (
                                <option
                                  key={target.id}
                                  value={target.slug}
                                  className="bg-zinc-900"
                                >
                                  {target.name} ({target.role})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => setPendingDeployRow(row)}
                              className="shrink-0 cursor-pointer rounded-lg border border-indigo-400/30 bg-indigo-500/20 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/35"
                            >
                              Deploy
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-500">
                            {currentUser?.role === "PKL"
                              ? "Khusus Non-PKL"
                              : "Login untuk deploy"}
                          </span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3.5 text-center">
                      {canDeleteTask ? (
                        <ActionMenu onDelete={() => deleteRow(row.id)} />
                      ) : (
                        <span
                          title="Hanya pemilik tugas atau Manager yang dapat menghapus"
                          className="text-[11px] text-zinc-600"
                        >
                          Terkunci
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Konfirmasi Deploy */}
      {pendingDeployRow &&
        (() => {
          const targetSlug =
            deployTargets[pendingDeployRow.id] ??
            availableTargets[0]?.slug ??
            "";
          const targetUser = users.find((u) => u.slug === targetSlug);
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
              <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-zinc-900/95 p-6 text-center shadow-2xl">
                <h2 className="text-base font-bold text-white">
                  Konfirmasi Deploy Tugas
                </h2>
                <p className="mt-2 text-sm text-zinc-300">
                  Apakah anda yakin ingin mengoper tugas{" "}
                  <span className="font-semibold text-white">
                    &ldquo;{pendingDeployRow.namaTugas}&rdquo;
                  </span>{" "}
                  ke{" "}
                  <span className="font-semibold text-cyan-300">
                    {targetUser
                      ? `${targetUser.name} (${targetUser.role})`
                      : "karyawan tujuan"}
                  </span>
                  ?
                </p>
                <div className="mt-5 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPendingDeployRow(null)}
                    className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleDeploy(pendingDeployRow);
                      setPendingDeployRow(null);
                    }}
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
                  >
                    Ya, Deploy
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </section>
  );
}
