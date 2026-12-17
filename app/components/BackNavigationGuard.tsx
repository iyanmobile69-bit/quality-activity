"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useUser } from "../context/UserContext";

export default function BackNavigationGuard() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useUser();

  const [showHint, setShowHint] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const backCountRef = useRef(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (pathname === "/") {
      // Pastikan Home memiliki guard state agar tombol Back tertangkap
      const currentState = window.history.state as { qaHomeGuard?: boolean } | null;
      if (!currentState?.qaHomeGuard) {
        window.history.pushState({ qaHomeGuard: true }, "", "/");
      }
    } else {
      backCountRef.current = 0;
    }
  }, [pathname]);

  useEffect(() => {
    const onPopState = () => {
      if (pathnameRef.current !== "/") {
        return;
      }

      // Tahan tetap di Home
      window.history.pushState({ qaHomeGuard: true }, "", "/");

      backCountRef.current += 1;
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }

      if (backCountRef.current === 1) {
        setShowHint(true);
        resetTimerRef.current = setTimeout(() => {
          backCountRef.current = 0;
          setShowHint(false);
        }, 3000);
      } else {
        backCountRef.current = 0;
        setShowHint(false);
        setShowExitConfirm(true);
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  return (
    <>
      {showHint && !showExitConfirm && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/15 bg-zinc-900/95 px-4 py-2.5 text-xs font-medium text-zinc-200 shadow-xl backdrop-blur-xl">
          Tekan Back sekali lagi untuk keluar dari lokasi ini
        </div>
      )}

      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-zinc-900/95 p-6 text-center shadow-2xl">
            <h2 className="text-base font-bold text-white">
              Konfirmasi Keluar
            </h2>
            <p className="mt-2 text-sm text-zinc-300">
              Apakah anda yakin ingin keluar dari lokasi ini?
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  logout();
                  router.replace("/login");
                }}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-500/25 transition hover:opacity-90"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
