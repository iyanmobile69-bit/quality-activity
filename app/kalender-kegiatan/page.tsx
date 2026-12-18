"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import ActionMenu from "../components/ActionMenu";
import { useUser } from "../context/UserContext";
import {
  fetchJsonWithEtag,
  useSmartSync,
  type EtagFetcherState,
} from "../lib/useSmartSync";

interface CalendarEvent {
  id: number;
  date: string; // YYYY-MM-DD
  title: string;
  time: string;
  location: string;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function formatDateKey(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function formatReadableDate(dateKey: string): string {
  if (!dateKey) return "-";
  const [y, m, d] = dateKey.split("-").map(Number);
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

export default function KalenderKegiatanPage() {
  const { currentUser } = useUser();
  const canManageCalendar =
    currentUser?.role === "Manager" ||
    currentUser?.role === "Supervisor" ||
    currentUser?.role === "Foreman";

  const [todayKey, setTodayKey] = useState("");

  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11);
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    const syncToday = (init = false) => {
      const now = new Date();
      const currentKey = formatDateKey(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );
      setTodayKey((prev) => (prev === currentKey ? prev : currentKey));
      if (init) {
        setViewYear(now.getFullYear());
        setViewMonth(now.getMonth());
        setSelectedDate((prev) => prev || currentKey);
      }
    };

    const rafId = requestAnimationFrame(() => syncToday(true));
    const timer = setInterval(() => syncToday(false), 60000);
    const onVisibility = () => syncToday(false);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [eventTitle, setEventTitle] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editTime, setEditTime] = useState("");

  const etagStateRef = useRef<EtagFetcherState>({ etag: null, inFlight: false });

  const syncCalendar = useCallback(async () => {
    const data = await fetchJsonWithEtag<{ events?: CalendarEvent[] }>(
      "/api/calendar",
      etagStateRef.current
    );
    if (data?.events) {
      setEvents(data.events);
    }
  }, []);

  useSmartSync({
    enabled: Boolean(currentUser),
    intervalMs: 30000,
    syncFn: syncCalendar,
  });

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(formatDateKey(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  const handleAddEvent = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canManageCalendar) return;
    const trimmed = eventTitle.trim();
    if (!trimmed) return;

    fetch("/api/calendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: selectedDate,
        title: trimmed,
        time: eventTime.trim() || "Sepanjang hari",
        location: eventLocation.trim() || "-",
        actorSlug: currentUser?.slug ?? "",
        actorName: currentUser?.name ?? "",
        actorRole: currentUser?.role ?? "",
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.event) {
          setEvents((prev) => [...prev, data.event]);
        }
      })
      .catch(() => {});
    setEventTitle("");
    setEventTime("");
    setEventLocation("");
  };

  const deleteEvent = (id: number) => {
    if (!canManageCalendar) return;
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    fetch(`/api/calendar?id=${id}`, { method: "DELETE" }).catch(() => {});
  };

  const saveEditEvent = (id: number) => {
    if (!canManageCalendar || !editTitle.trim()) return;
    const nextTitle = editTitle.trim();
    const nextTime = editTime.trim() || "Sepanjang hari";
    const nextLoc = editLocation.trim() || "-";

    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === id
          ? { ...ev, title: nextTitle, time: nextTime, location: nextLoc }
          : ev
      )
    );
    setEditingEventId(null);
    fetch("/api/calendar", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        title: nextTitle,
        time: nextTime,
        location: nextLoc,
      }),
    }).catch(() => {});
  };

  const selectedDayEvents = events.filter((ev) => ev.date === selectedDate);

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="mb-3 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1 text-xs font-medium text-indigo-300">
            Kalender Kegiatan
          </span>
          <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Kalender Kegiatan
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Pilih tanggal untuk mencatat rencana kegiatan di hari tersebut.
          </p>
        </div>
        <button
          type="button"
          onClick={goToToday}
          className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
        >
          Hari Ini
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Grid Kalender */}
        <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 backdrop-blur-xl sm:p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={goToPrevMonth}
              aria-label="Bulan sebelumnya"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="text-base font-semibold text-white">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h2>
            <button
              type="button"
              onClick={goToNextMonth}
              aria-label="Bulan berikutnya"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-zinc-400">
            {DAY_NAMES.map((day) => (
              <div key={day} className="py-1.5">
                {day}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-11" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateKey = formatDateKey(viewYear, viewMonth, day);
              const isSelected = selectedDate === dateKey;
              const isToday = todayKey === dateKey;
              const hasEvents = events.some((ev) => ev.date === dateKey);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDate(dateKey)}
                  className={`relative flex h-11 cursor-pointer flex-col items-center justify-center rounded-xl text-sm font-medium transition-all duration-200 ${
                    isSelected
                      ? "bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/30"
                      : isToday
                      ? "border border-cyan-400/50 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
                      : "text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{day}</span>
                  {hasEvents && (
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-white" : "bg-cyan-400"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel Catatan Kegiatan Tanggal Terpilih */}
        <div className="flex flex-col rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-xl lg:col-span-2">
          <div className="border-b border-white/10 pb-3">
            <p className="text-xs font-medium uppercase tracking-wider text-cyan-400">
              Tanggal Dipilih
            </p>
            <h3 className="mt-0.5 text-lg font-semibold text-white">
              {formatReadableDate(selectedDate)}
            </h3>
          </div>

            {canManageCalendar ? (
              <form onSubmit={handleAddEvent} className="mt-4 space-y-2.5">
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Nama kegiatan..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
                <input
                  type="text"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="Tempat / lokasi..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    placeholder="Jam (cth: 10:00)"
                    className="w-full rounded-xl border border-white/10 bg-zinc-950/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                  />
                  <button
                    type="submit"
                    className="shrink-0 cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            ) : (
              <p className="mt-4 rounded-xl border border-white/10 bg-zinc-950/50 px-3.5 py-2.5 text-xs text-zinc-400">
                Hanya Manager, Supervisor, dan Foreman yang dapat menambah atau menghapus kegiatan.
              </p>
            )}

          <div className="mt-5 flex-1">
            <p className="mb-2.5 text-xs font-medium text-zinc-400">
              Kegiatan ({selectedDayEvents.length})
            </p>
            {selectedDayEvents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-zinc-500">
                Belum ada kegiatan di tanggal ini.
              </p>
            ) : (
              <ul className="space-y-2">
                {selectedDayEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="rounded-xl border border-white/10 bg-zinc-950/60 px-3.5 py-2.5"
                  >
                    {editingEventId === ev.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value)}
                            placeholder="Tempat"
                            className="w-full rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
                          />
                          <input
                            type="text"
                            value={editTime}
                            onChange={(e) => setEditTime(e.target.value)}
                            placeholder="Jam"
                            className="w-24 rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingEventId(null)}
                            className="cursor-pointer rounded-lg px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEditEvent(ev.id)}
                            className="cursor-pointer rounded-lg bg-cyan-500/20 px-3 py-1 text-xs font-medium text-cyan-300"
                          >
                            Simpan
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-100">
                            {ev.title}
                          </p>
                          <p className="truncate text-xs text-cyan-400">
                            {ev.time} • {ev.location}
                          </p>
                        </div>
                        {canManageCalendar && (
                          <ActionMenu
                            onEdit={() => {
                              setEditingEventId(ev.id);
                              setEditTitle(ev.title);
                              setEditLocation(ev.location);
                              setEditTime(ev.time);
                            }}
                            onDelete={() => deleteEvent(ev.id)}
                          />
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
