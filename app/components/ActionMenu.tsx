"use client";

import { AlertTriangle, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface ExtraActionItem {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
}

interface ActionMenuProps {
  onEdit?: () => void;
  onDelete?: () => void;
  disableDelete?: boolean;
  editLabel?: string;
  deleteLabel?: string;
  confirmMessage?: string;
  extraActions?: ExtraActionItem[];
}

export default function ActionMenu({
  onEdit,
  onDelete,
  disableDelete = false,
  editLabel = "Edit",
  deleteLabel = "Hapus",
  confirmMessage = "Apakah anda yakin ingin menghapus data ini?",
  extraActions = [],
}: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onScrollOrResize = () => setOpen(false);

    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  const handleToggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 136;
      setMenuPos({
        top: rect.bottom + 6,
        left: Math.max(8, rect.right - menuWidth),
      });
    }
    setOpen(true);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label="Menu aksi"
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{ top: menuPos.top, left: menuPos.left }}
            className="fixed z-50 w-34 overflow-hidden rounded-xl border border-white/15 bg-zinc-900/95 p-1 shadow-xl backdrop-blur-xl"
          >
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onEdit();
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-zinc-200 transition hover:bg-white/10 hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5 text-cyan-400" />
                <span>{editLabel}</span>
              </button>
            )}
            {extraActions.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-zinc-200 transition hover:bg-white/10 hover:text-white"
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
            {onDelete && (
              <button
                type="button"
                disabled={disableDelete}
                onClick={() => {
                  setOpen(false);
                  setConfirmOpen(true);
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-rose-300 transition hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{deleteLabel}</span>
              </button>
            )}
          </div>,
          document.body
        )}

      {confirmOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-zinc-900/95 p-6 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-white">
                Konfirmasi Hapus
              </h2>
              <p className="mt-2 text-sm text-zinc-300">{confirmMessage}</p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    onDelete?.();
                  }}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-500/25 transition hover:opacity-90"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
