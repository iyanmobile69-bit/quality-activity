"use client";

import { ArrowLeft, Search, Send, Users } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import UserAvatar from "../components/UserAvatar";
import { useChat } from "../context/ChatContext";
import { useUser } from "../context/UserContext";

export default function ChatPage() {
  const { users, currentUser } = useUser();
  const {
    messages,
    getUnreadCount,
    getLatestMessage,
    markAsRead,
    sendMessage,
  } = useChat();

  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [text, setText] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [mobileShowRoom, setMobileShowRoom] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Tandai sudah dibaca saat membuka atau menerima pesan di ruang chat aktif
  useEffect(() => {
    markAsRead(selectedSlug);
  }, [selectedSlug, messages.length, markAsRead]);

  // Urutkan kontak berdasarkan pesan terbaru di posisi paling atas
  const sortedOtherUsers = [...users]
    .filter((u) => u.slug !== currentUser?.slug)
    .filter((u) =>
      u.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    )
    .sort((a, b) => {
      const aLast = getLatestMessage(a.slug)?.id ?? 0;
      const bLast = getLatestMessage(b.slug)?.id ?? 0;
      return bLast - aLast;
    });

  const selectedPeer =
    selectedSlug === "all"
      ? null
      : users.find((u) => u.slug === selectedSlug) ?? null;

  const activeMessages = messages.filter((m) => {
    if (selectedSlug === "all") {
      return m.receiverSlug === "all";
    }
    if (!currentUser) return false;
    return (
      (m.senderSlug === currentUser.slug && m.receiverSlug === selectedSlug) ||
      (m.senderSlug === selectedSlug && m.receiverSlug === currentUser.slug)
    );
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, selectedSlug]);

  const handleSend = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUser || !text.trim()) return;
    const msg = text;
    setText("");
    setSendError(null);
    const res = await sendMessage(selectedSlug, msg);
    if (!res.ok) {
      setText(msg);
      setSendError(res.error || "Gagal mengirim pesan.");
    }
  };

  if (!currentUser) return null;

  const groupLatest = getLatestMessage("all");
  const groupUnread = getUnreadCount("all");

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5">
        <span className="mb-2 inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-300">
          Komunikasi Tim
        </span>
        <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
          Chat Antar Karyawan
        </h1>
      </div>

      <div className="grid h-[calc(100vh-12.5rem)] min-h-[460px] overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/75 backdrop-blur-xl md:grid-cols-3">
        {/* Daftar Kontak (terbaru di paling atas) */}
        <div
          className={`flex h-full min-h-0 flex-col border-r border-white/10 ${
            mobileShowRoom ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="border-b border-white/10 p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama karyawan..."
                className="w-full rounded-xl border border-white/10 bg-zinc-950/75 py-2 pl-8 pr-3 text-xs text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
              />
            </div>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {/* Grup Semua Karyawan */}
            <button
              type="button"
              onClick={() => {
                setSelectedSlug("all");
                setMobileShowRoom(true);
                markAsRead("all");
              }}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                selectedSlug === "all"
                  ? "bg-gradient-to-r from-indigo-500/25 to-cyan-500/20 text-white ring-1 ring-white/15"
                  : "text-zinc-300 hover:bg-white/5"
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/25 text-cyan-300">
                <Users className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold">
                    Grup Semua Karyawan
                  </p>
                  {groupUnread > 0 && (
                    <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {groupUnread}
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-zinc-400">
                  {groupLatest ? groupLatest.message : "Diskusi terbuka seluruh tim"}
                </p>
              </div>
            </button>

            <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Pesan Pribadi (Terbaru di Atas)
            </p>

            {sortedOtherUsers.map((u) => {
              const active = selectedSlug === u.slug;
              const latest = getLatestMessage(u.slug);
              const unread = getUnreadCount(u.slug);

              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(u.slug);
                    setMobileShowRoom(true);
                    markAsRead(u.slug);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                    active
                      ? "bg-gradient-to-r from-indigo-500/25 to-cyan-500/20 text-white ring-1 ring-white/15"
                      : "text-zinc-300 hover:bg-white/5"
                  }`}
                >
                  <UserAvatar
                    src={u.avatarUrl}
                    alt={u.name}
                    sizeClass="h-9 w-9"
                    iconClass="h-4 w-4"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">{u.name}</p>
                      {unread > 0 ? (
                        <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      ) : latest ? (
                        <span className="shrink-0 text-[10px] text-zinc-500">
                          {latest.createdAt}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[11px] text-zinc-400">
                      {latest ? latest.message : u.role}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ruang Chat */}
        <div
          className={`flex h-full min-h-0 flex-col md:col-span-2 ${
            mobileShowRoom ? "flex" : "hidden md:flex"
          }`}
        >
          {/* Chat Header */}
          <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.02] px-4 py-3">
            <button
              type="button"
              onClick={() => setMobileShowRoom(false)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 md:hidden"
              aria-label="Kembali ke daftar kontak"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            {selectedPeer ? (
              <UserAvatar
                src={selectedPeer.avatarUrl}
                alt={selectedPeer.name}
                sizeClass="h-9 w-9"
                iconClass="h-4 w-4"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/25 text-cyan-300">
                <Users className="h-4 w-4" />
              </span>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {selectedPeer ? selectedPeer.name : "Grup Semua Karyawan"}
              </p>
              <p className="text-[11px] text-cyan-400">
                {selectedPeer ? selectedPeer.role : `${users.length} anggota`}
              </p>
            </div>
          </div>

          {/* Messages List */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {activeMessages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center text-xs text-zinc-500">
                Belum ada pesan. Mulai percakapan sekarang!
              </div>
            ) : (
              activeMessages.map((m) => {
                const isMine = m.senderSlug === currentUser.slug;
                const sender = users.find((u) => u.slug === m.senderSlug);
                return (
                  <div
                    key={m.id}
                    className={`flex items-end gap-2 ${
                      isMine ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isMine && (
                      <UserAvatar
                        src={sender?.avatarUrl}
                        alt={sender?.name ?? m.senderSlug}
                        sizeClass="h-7 w-7"
                        iconClass="h-3.5 w-3.5"
                      />
                    )}

                    <div
                      className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        isMine
                          ? "rounded-br-sm bg-gradient-to-r from-indigo-500 to-cyan-500 text-white"
                          : "rounded-bl-sm border border-white/10 bg-zinc-950/75 text-zinc-100"
                      }`}
                    >
                      {!isMine && selectedSlug === "all" && (
                        <p className="mb-0.5 text-[11px] font-semibold text-cyan-300">
                          {sender?.name ?? m.senderSlug}{" "}
                          <span className="font-normal text-zinc-400">
                            ({sender?.role ?? ""})
                          </span>
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words text-xs sm:text-sm">
                        {m.message}
                      </p>
                      <p
                        className={`mt-1 text-right text-[10px] ${
                          isMine ? "text-white/75" : "text-zinc-500"
                        }`}
                      >
                        {m.createdAt}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Form */}
          {sendError && (
            <p className="border-t border-rose-500/20 bg-rose-500/10 px-4 py-1.5 text-xs text-rose-300">
              {sendError}
            </p>
          )}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-white/10 bg-zinc-950/50 p-3"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Tulis pesan ke ${
                selectedPeer ? selectedPeer.name : "Grup Semua Karyawan"
              }...`}
              className="flex-1 rounded-xl border border-white/10 bg-zinc-950/80 px-4 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
            />
            <button
              type="submit"
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
