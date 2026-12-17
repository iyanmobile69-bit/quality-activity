"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import ActionMenu from "../components/ActionMenu";
import UserAvatar from "../components/UserAvatar";
import { ROLE_OPTIONS, useUser, type UserRole } from "../context/UserContext";

export default function UserManagementPage() {
  const {
    users,
    currentUser,
    addUser,
    deleteUser,
    updateUserRole,
    resetPassword,
  } = useUser();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("Staf");
  const [password, setPassword] = useState("123456");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Edit user state ("role" | "password" | null)
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editMode, setEditMode] = useState<"role" | "password" | null>(null);
  const [editRole, setEditRole] = useState<UserRole>("Staf");
  const [newPassword, setNewPassword] = useState("");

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
            Halaman User Management hanya dapat diakses oleh pengguna dengan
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

  const handleAddUser = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await addUser({ name, email, role, password });
    setFeedback(res.message);
    if (res.ok) {
      setName("");
      setEmail("");
      setRole("Staf");
      setPassword("123456");
    }
  };

  const handleStartEditRole = (uId: number, currentRole: UserRole) => {
    setEditingUserId(uId);
    setEditMode("role");
    setEditRole(currentRole);
  };

  const handleStartResetPass = (uId: number) => {
    setEditingUserId(uId);
    setEditMode("password");
    setNewPassword("");
  };

  const handleSaveEdit = async (
    uId: number,
    userName: string,
    isSelf: boolean,
    originalRole: UserRole
  ) => {
    if (editMode === "role") {
      if (!isSelf && editRole !== originalRole) {
        updateUserRole(uId, editRole);
      }
      setFeedback(`Role untuk ${userName} berhasil diperbarui.`);
      setEditingUserId(null);
      setEditMode(null);
      return;
    }

    if (editMode === "password") {
      const candidate = newPassword.trim() || "123456";
      const res = await resetPassword(uId, candidate);
      if (!res.ok) {
        setFeedback(res.message);
        return;
      }
      setFeedback(`Password untuk ${userName} berhasil direset.`);
      setEditingUserId(null);
      setEditMode(null);
      setNewPassword("");
    }
  };

  const renderEditPanel = (
    uId: number,
    userName: string,
    isSelf: boolean,
    originalRole: UserRole
  ) => (
    <div className="space-y-3 rounded-xl border border-indigo-400/25 bg-zinc-950/80 p-3">
      {editMode === "role" && (
        <div>
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Pilih Role / Jabatan
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ROLE_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setEditRole(r)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  editRole === r
                    ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white"
                    : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {editMode === "password" && (
        <div>
          <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Reset Password Baru (Min. 6 karakter)
          </p>
          <input
            type="text"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Contoh: 123456"
            className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-400"
          />
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setEditingUserId(null);
            setEditMode(null);
            setNewPassword("");
          }}
          className="cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => handleSaveEdit(uId, userName, isSelf, originalRole)}
          className="cursor-pointer rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          Simpan
        </button>
      </div>
    </div>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-medium text-indigo-300">
          Khusus Manager
        </span>
        <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
          User Management
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Tambah user baru, edit jabatan, reset password, atau hapus user ({users.length} akun).
        </p>
      </div>

      {feedback && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-200">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer text-xs text-cyan-300 hover:text-white"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Form Tambah User */}
      <form
        onSubmit={handleAddUser}
        className="mb-8 grid gap-3 rounded-2xl border border-white/10 bg-zinc-900/75 p-4 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-5"
      >
        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Nama
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama user..."
            className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@quality.com"
            className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Role / Jabatan
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-sm text-white outline-none focus:border-indigo-400/70"
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Password Awal (Min. 6)
          </label>
          <input
            type="text"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="123456"
            className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
          >
            + Tambah User
          </button>
        </div>
      </form>

      {/* Mobile Card View (< md) */}
      <div className="space-y-3 md:hidden">
        {users.map((u) => {
          const isSelf = u.id === currentUser.id;
          const isEditing = editingUserId === u.id;
          return (
            <div
              key={`mob-u-${u.id}`}
              className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <UserAvatar
                    src={u.avatarUrl}
                    alt={u.name}
                    sizeClass="h-8 w-8"
                    iconClass="h-4 w-4"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {u.name}
                      {isSelf && (
                        <span className="ml-2 inline-block rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] text-indigo-300">
                          Anda
                        </span>
                      )}
                    </p>
                    <p className="truncate font-mono text-[11px] text-zinc-400">
                      {u.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-block whitespace-nowrap rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-cyan-300">
                    {u.role}
                  </span>
                  <ActionMenu
                    editLabel="Edit Role"
                    onEdit={
                      !isSelf
                        ? () => handleStartEditRole(u.id, u.role)
                        : undefined
                    }
                    extraActions={[
                      {
                        label: "Reset Pass",
                        icon: <KeyRound className="h-3.5 w-3.5 text-amber-300" />,
                        onClick: () => handleStartResetPass(u.id),
                      },
                    ]}
                    disableDelete={isSelf}
                    onDelete={() => {
                      deleteUser(u.id);
                      setFeedback(`User ${u.name} dihapus.`);
                    }}
                  />
                </div>
              </div>

              {isEditing && (
                <div className="mt-3">
                  {renderEditPanel(u.id, u.name, isSelf, u.role)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Table View (md+) */}
      <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/70 backdrop-blur-xl md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <th className="whitespace-nowrap px-4 py-3.5">Username / Nama</th>
                <th className="whitespace-nowrap px-4 py-3.5">Email</th>
                <th className="whitespace-nowrap px-4 py-3.5">Role / Jabatan</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {users.map((u) => {
                const isSelf = u.id === currentUser.id;
                const isEditing = editingUserId === u.id;

                return (
                  <tr
                    key={u.id}
                    className="transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="px-4 py-3 font-medium text-zinc-100">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          src={u.avatarUrl}
                          alt={u.name}
                          sizeClass="h-7 w-7"
                          iconClass="h-3.5 w-3.5"
                        />
                        <span>{u.name}</span>
                        {isSelf && (
                          <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] text-indigo-300">
                            Anda
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-300">
                      {u.email}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        renderEditPanel(u.id, u.name, isSelf, u.role)
                      ) : (
                        <span className="inline-block whitespace-nowrap rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-cyan-300">
                          {u.role}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ActionMenu
                        editLabel="Edit Role"
                        onEdit={
                          !isSelf
                            ? () => handleStartEditRole(u.id, u.role)
                            : undefined
                        }
                        extraActions={[
                          {
                            label: "Reset Pass",
                            icon: (
                              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
                            ),
                            onClick: () => handleStartResetPass(u.id),
                          },
                        ]}
                        disableDelete={isSelf}
                        onDelete={() => {
                          deleteUser(u.id);
                          setFeedback(`User ${u.name} dihapus.`);
                        }}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
