"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type MouseEvent } from "react";
import { useUser } from "../context/UserContext";

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, login, logout } = useUser();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const rotateY = (x - 0.5) * 18;
    const rotateX = (0.5 - y) * 18;

    setTilt({
      rotateX,
      rotateY,
      glowX: x * 100,
      glowY: y * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await login(username, password);
    setStatusMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      router.replace("/");
    }
  };

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] md:min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      {/* 3D Ambient Floating Shapes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -left-16 top-16 h-64 w-64 rounded-full bg-indigo-600/25 blur-3xl animate-pulse"
          style={{ animationDuration: "5s" }}
        />
        <div
          className="absolute -right-16 bottom-12 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl animate-pulse"
          style={{ animationDuration: "7s" }}
        />

        {/* Floating 3D Cube Accent (Left) */}
        <div className="animate-float-3d-a hidden lg:block absolute left-[12%] top-[28%] h-20 w-20 rounded-2xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500/20 to-purple-500/10 shadow-2xl shadow-indigo-500/20 backdrop-blur-md" />

        {/* Floating 3D Ring Accent (Right) */}
        <div className="animate-float-3d-b hidden lg:block absolute right-[12%] bottom-[24%] h-24 w-24 rounded-full border-4 border-cyan-400/30 bg-gradient-to-tr from-cyan-500/10 to-purple-500/20 shadow-2xl shadow-cyan-500/20 backdrop-blur-md" />
      </div>

      {/* 3D Perspective Stage */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative w-full max-w-md [perspective:1200px]"
      >
        {/* 3D Extruded Backplate for Depth */}
        <div
          className="relative rounded-3xl border border-white/15 bg-zinc-900/75 p-6 shadow-[0_30px_70px_-15px_rgba(79,70,229,0.35),0_20px_40px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl transition-transform duration-200 ease-out [transform-style:preserve-3d] sm:p-8"
          style={{
            transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
          }}
        >
          {/* Dynamic Specular Sheen */}
          <div
            className="pointer-events-none absolute inset-0 rounded-3xl opacity-60 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(255,255,255,0.14), transparent 60%)`,
            }}
          />

          {/* 3D Bottom Edge Thickness */}
          <div className="pointer-events-none absolute inset-x-3 -bottom-2.5 h-3 rounded-b-3xl bg-gradient-to-r from-indigo-950/90 via-purple-950/90 to-cyan-950/90 blur-[1px] [transform:translateZ(-14px)]" />

          {/* Header (Raised in Z-space) */}
          <div className="relative text-center [transform:translateZ(36px)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Quality Activity"
              className="mx-auto mb-3 h-16 w-16 object-contain drop-shadow-[0_12px_20px_rgba(99,102,241,0.45)]"
            />
            <h1 className="bg-gradient-to-r from-white via-zinc-100 to-zinc-300 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
              Quality Activity
            </h1>
            <p className="mt-1.5 text-sm text-zinc-400">
              Masuk ke akun Anda untuk melanjutkan
            </p>
          </div>

          {/* Form (Raised in Z-space) */}
          <form
            onSubmit={handleSubmit}
            className="relative mt-7 space-y-5 [transform:translateZ(24px)]"
          >
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-zinc-300"
              >
                Username
              </label>
              <input
                id="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: Akrimni"
                className="w-full rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3 text-sm text-white placeholder-zinc-500 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] outline-none transition-all duration-200 focus:border-indigo-400/70 focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium uppercase tracking-wider text-zinc-300"
                >
                  Password
                </label>
                <span className="text-[11px] text-zinc-400">
                  Min. 6 karakter
                </span>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3 pr-16 text-sm text-white placeholder-zinc-500 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] outline-none transition-all duration-200 focus:border-indigo-400/70 focus:ring-2 focus:ring-indigo-500/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-medium text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-400">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-white/20 bg-zinc-900 accent-indigo-500"
                />
                <span>Ingat saya</span>
              </label>
            </div>

            {statusMsg && (
              <p
                className={`rounded-xl border px-3 py-2 text-xs ${
                  statusMsg.ok
                    ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                    : "border-rose-400/30 bg-rose-500/15 text-rose-300"
                }`}
              >
                {statusMsg.text}
              </p>
            )}

            {/* Tactile 3D Push Button */}
            <button
              type="submit"
              className="group relative w-full cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_6px_0_0_#312e81,0_14px_28px_-6px_rgba(99,102,241,0.55)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_0_0_#312e81,0_18px_32px_-6px_rgba(99,102,241,0.65)] active:translate-y-1 active:shadow-[0_2px_0_0_#312e81,0_6px_12px_-4px_rgba(99,102,241,0.4)]"
            >
              Sign In
            </button>
          </form>

          {/* Current Session & Demo Info */}
          <div className="relative mt-6 space-y-2 text-center text-xs text-zinc-400 [transform:translateZ(16px)]">
            {currentUser ? (
              <div className="flex items-center justify-center gap-2">
                <span>
                  Aktif: <strong className="text-white">{currentUser.name}</strong> (
                  {currentUser.role})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setStatusMsg(null);
                  }}
                  className="cursor-pointer text-rose-400 hover:underline"
                >
                  Logout
                </button>
              </div>
            ) : (
              <span>Belum masuk ke akun mana pun.</span>
            )}
            <p className="text-[11px] text-zinc-500">
              Username = Nama masing-masing (cth: Akrimni / Angga) •{" "}
              <span className="whitespace-nowrap">Password awal: 123456</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
