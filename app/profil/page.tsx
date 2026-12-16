"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import {
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent,
} from "react";
import UserAvatar from "../components/UserAvatar";
import { useUser } from "../context/UserContext";

const PREVIEW_SIZE = 128; // matches h-32 w-32 (128px)

function renderEditedSquareDataUrl(
  src: string,
  zoom: number,
  offsetX: number,
  offsetY: number
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const size = 320;
      const ratio = size / PREVIEW_SIZE;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(src);
        return;
      }

      const baseScale = Math.max(size / img.width, size / img.height);
      const scale = baseScale * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (size - drawW) / 2 + offsetX * ratio;
      const dy = (size - drawH) / 2 + offsetY * ratio;

      ctx.drawImage(img, dx, dy, drawW, drawH);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export default function ProfilPage() {
  const { currentUser, updateAvatar, changeOwnPassword } = useUser();
  const [draftSrc, setDraftSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isEditingZoom, setIsEditingZoom] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Ganti password state
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  if (!currentUser) {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <div className="rounded-3xl border border-white/10 bg-zinc-900/75 p-8 backdrop-blur-xl">
          <h1 className="text-2xl font-bold text-white">Belum Login</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Silakan login terlebih dahulu untuk mengatur foto profil Anda.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Ke Halaman Login
          </Link>
        </div>
      </section>
    );
  }

  const clampOffset = (val: number) => Math.max(-80, Math.min(80, val));

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraftSrc(reader.result);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setIsEditingZoom(true);
        setSavedMsg(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSave = async () => {
    if (!draftSrc) return;
    const finalUrl = await renderEditedSquareDataUrl(
      draftSrc,
      zoom,
      offset.x,
      offset.y
    );
    updateAvatar(currentUser.id, finalUrl);
    setDraftSrc(null);
    setIsEditingZoom(false);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setSavedMsg("Foto profil berhasil disimpan.");
  };

  const handleCancel = () => {
    setDraftSrc(null);
    setIsEditingZoom(false);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleStartEditExisting = () => {
    if (!currentUser.avatarUrl) return;
    setDraftSrc(currentUser.avatarUrl);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setIsEditingZoom(true);
    setSavedMsg(null);
  };

  const handleRemoveAvatar = () => {
    updateAvatar(currentUser.id, undefined);
    setDraftSrc(null);
    setIsEditingZoom(false);
    setOffset({ x: 0, y: 0 });
    setSavedMsg("Foto profil dihapus.");
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset({
      x: clampOffset(Math.round(dragStartRef.current.startX + dx)),
      y: clampOffset(Math.round(dragStartRef.current.startY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const nudgeOffset = (dx: number, dy: number) => {
    setOffset((prev) => ({
      x: clampOffset(prev.x + dx),
      y: clampOffset(prev.y + dy),
    }));
  };

  const handlePasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPwdMsg({
        ok: false,
        text: "Konfirmasi password baru tidak cocok.",
      });
      return;
    }
    const res = await changeOwnPassword(currentUser.id, oldPassword, newPassword);
    setPwdMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <section className="mx-auto max-w-2xl px-6 py-14">
      <div className="mb-8 text-center">
        <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-medium text-indigo-300">
          Profil Saya
        </span>
        <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
          Pengaturan Profil
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          Atur foto profil Anda sesuai keinginan.
        </p>
      </div>

      <div className="rounded-3xl border border-white/10 bg-zinc-900/75 p-8 backdrop-blur-xl">
        <div className="flex flex-col items-center text-center">
          {/* Avatar Preview (draggable when editing) */}
          {draftSrc ? (
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              title="Geser foto untuk menyesuaikan posisi"
              className="relative mb-3 h-32 w-32 cursor-grab touch-none overflow-hidden rounded-full border-2 border-cyan-400/60 bg-zinc-950 shadow-xl shadow-indigo-500/25 active:cursor-grabbing"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={draftSrc}
                alt="Preview foto profil"
                draggable={false}
                className="pointer-events-none h-full w-full select-none object-cover"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                }}
              />
            </div>
          ) : (
            <div className="mb-5">
              <UserAvatar
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                sizeClass="h-32 w-32"
                iconClass="h-16 w-16"
                roundedClass="rounded-full"
              />
            </div>
          )}

          {draftSrc && (
            <p className="mb-4 text-[11px] text-cyan-300">
              Geser foto langsung atau gunakan tombol arah di bawah
            </p>
          )}

          <h2 className="text-xl font-bold text-white">{currentUser.name}</h2>
          <p className="mt-1 text-xs font-medium text-cyan-400">
            {currentUser.role}
          </p>
          <p className="mt-1 font-mono text-xs text-zinc-400">
            {currentUser.email}
          </p>

          {savedMsg && (
            <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-300">
              {savedMsg}
            </p>
          )}

          {/* Draft Mode: Edit (Zoom + Posisi Kiri/Kanan/Atas/Bawah), Simpan, Batal */}
          {draftSrc ? (
            <div className="mt-6 w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-zinc-950/60 p-4">
              {isEditingZoom && (
                <>
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs text-zinc-300">
                      <span>Zoom Foto</span>
                      <span className="font-mono text-cyan-300">
                        {zoom.toFixed(1)}x
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(1))))
                        }
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                        title="Zoom Out"
                      >
                        <ZoomOut className="h-4 w-4" />
                      </button>
                      <input
                        type="range"
                        min={1}
                        max={2.5}
                        step={0.1}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="flex-1 accent-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(1))))
                        }
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                        title="Zoom In"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Posisi Kiri, Kanan, Atas, Bawah */}
                  <div className="border-t border-white/10 pt-3">
                    <div className="mb-2 flex items-center justify-between text-xs text-zinc-300">
                      <span>Posisi Foto</span>
                      <button
                        type="button"
                        onClick={() => setOffset({ x: 0, y: 0 })}
                        className="cursor-pointer text-[11px] text-cyan-400 hover:underline"
                      >
                        Reset Posisi
                      </button>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => nudgeOffset(-6, 0)}
                        title="Geser Kiri"
                        className="flex h-8 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeOffset(0, -6)}
                        title="Geser Atas"
                        className="flex h-8 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeOffset(0, 6)}
                        title="Geser Bawah"
                        className="flex h-8 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeOffset(6, 0)}
                        title="Geser Kanan"
                        className="flex h-8 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleSave}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingZoom((prev) => !prev)}
                  className="cursor-pointer rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-xs font-medium text-cyan-300 transition hover:bg-cyan-500/20"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <label className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90">
                Pilih Foto Profil
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {currentUser.avatarUrl && (
                <>
                  <button
                    type="button"
                    onClick={handleStartEditExisting}
                    className="cursor-pointer rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-sm font-medium text-cyan-300 transition hover:bg-cyan-500/20"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="cursor-pointer rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/20"
                  >
                    Hapus Foto
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Ganti Password Pribadi */}
      <form
        onSubmit={handlePasswordSubmit}
        autoComplete="off"
        suppressHydrationWarning
        className="mt-6 rounded-3xl border border-white/10 bg-zinc-900/75 p-7 backdrop-blur-xl"
      >
        <h2 className="text-lg font-bold text-white">Ganti Password</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Masukkan password sebelumnya untuk mengganti password akun Anda (minimal 6 karakter).
        </p>

        {pwdMsg && (
          <p
            className={`mt-4 rounded-xl border px-4 py-2.5 text-xs ${
              pwdMsg.ok
                ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                : "border-rose-400/30 bg-rose-500/15 text-rose-300"
            }`}
          >
            {pwdMsg.text}
          </p>
        )}

        <div className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="old-password"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Password Sebelumnya
            </label>
            <input
              id="old-password"
              type="password"
              required
              autoComplete="current-password"
              suppressHydrationWarning
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Masukkan password saat ini"
              className="w-full rounded-xl border border-white/10 bg-zinc-950/75 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
            />
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Password Baru (Min. 6 karakter)
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              suppressHydrationWarning
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-white/10 bg-zinc-950/75 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Konfirmasi Password Baru
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              suppressHydrationWarning
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-white/10 bg-zinc-950/75 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
          >
            Simpan Password Baru
          </button>
        </div>
      </form>
    </section>
  );
}
