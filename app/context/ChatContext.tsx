"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  getLocalSnapshot,
  getServerSnapshotNull,
  parseLocalJson,
  subscribeLocalStore,
  writeLocalStore,
} from "../lib/localStore";
import { useUser } from "./UserContext";

export interface ChatMessage {
  id: number;
  senderSlug: string;
  receiverSlug: string;
  message: string;
  createdAt: string;
}

type ReadMap = Record<string, number>;

interface ChatContextValue {
  messages: ChatMessage[];
  totalUnread: number;
  getUnreadCount: (conversationKey: string) => number;
  getLatestMessage: (conversationKey: string) => ChatMessage | undefined;
  markAsRead: (conversationKey: string) => void;
  sendMessage: (
    receiverSlug: string,
    message: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useUser();
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const readKey = currentUser ? `qa_chat_read_v1_${currentUser.slug}` : "";

  const subscribeRead = useCallback(
    (cb: () => void) => (readKey ? subscribeLocalStore(cb) : () => {}),
    [readKey]
  );

  const getReadSnapshot = useCallback(
    () => (readKey ? getLocalSnapshot(readKey) : null),
    [readKey]
  );

  const readRaw = useSyncExternalStore(
    subscribeRead,
    getReadSnapshot,
    getServerSnapshotNull
  );
  const readMap = parseLocalJson<ReadMap>(readRaw, {});

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    let lastJson = "";

    const syncChat = () => {
      fetch("/api/chat", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data?.messages) return;
          const nextJson = JSON.stringify(data.messages);
          if (nextJson !== lastJson) {
            lastJson = nextJson;
            setMessages(data.messages);
          }
        })
        .catch(() => {});
    };

    syncChat();
    const timer = setInterval(syncChat, 2000);
    window.addEventListener("focus", syncChat);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", syncChat);
    };
  }, [currentUser]);

  const getConversationMessages = useCallback(
    (conversationKey: string): ChatMessage[] => {
      if (!currentUser) return [];
      if (conversationKey === "all") {
        return messages.filter((m) => m.receiverSlug === "all");
      }
      return messages.filter(
        (m) =>
          (m.senderSlug === currentUser.slug &&
            m.receiverSlug === conversationKey) ||
          (m.senderSlug === conversationKey &&
            m.receiverSlug === currentUser.slug)
      );
    },
    [currentUser, messages]
  );

  const getLatestMessage = useCallback(
    (conversationKey: string): ChatMessage | undefined => {
      const list = getConversationMessages(conversationKey);
      return list[list.length - 1];
    },
    [getConversationMessages]
  );

  const getUnreadCount = useCallback(
    (conversationKey: string): number => {
      if (!currentUser) return 0;
      const lastReadId = readMap[conversationKey] ?? 0;
      return getConversationMessages(conversationKey).filter(
        (m) => m.senderSlug !== currentUser.slug && m.id > lastReadId
      ).length;
    },
    [currentUser, getConversationMessages, readMap]
  );

  const markAsRead = useCallback(
    (conversationKey: string) => {
      if (!currentUser || !readKey) return;
      const list = getConversationMessages(conversationKey);
      const latestId = list[list.length - 1]?.id ?? 0;
      if (latestId > (readMap[conversationKey] ?? 0)) {
        writeLocalStore(readKey, { ...readMap, [conversationKey]: latestId });
      }
    },
    [currentUser, getConversationMessages, readKey, readMap]
  );

  const sendMessage = async (
    receiverSlug: string,
    message: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      return { ok: false, error: "Silakan login terlebih dahulu." };
    }
    const trimmed = message.trim();
    if (!trimmed) {
      return { ok: false, error: "Pesan kosong." };
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderSlug: currentUser.slug,
          receiverSlug,
          message: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.chatMessage) {
        return { ok: false, error: data?.error || "Gagal mengirim pesan." };
      }
      setMessages((prev) => [...prev, data.chatMessage]);
      if (readKey) {
        writeLocalStore(readKey, {
          ...readMap,
          [receiverSlug]: data.chatMessage.id,
        });
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Koneksi ke server gagal." };
    }
  };

  // Total unread across group + all private incoming messages
  const totalUnread = (() => {
    if (!currentUser) return 0;
    let count = getUnreadCount("all");
    const privateSenders = new Set(
      messages
        .filter((m) => m.receiverSlug === currentUser.slug)
        .map((m) => m.senderSlug)
    );
    privateSenders.forEach((slug) => {
      count += getUnreadCount(slug);
    });
    return count;
  })();

  return (
    <ChatContext.Provider
      value={{
        messages,
        totalUnread,
        getUnreadCount,
        getLatestMessage,
        markAsRead,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error("useChat must be used inside ChatProvider");
  }
  return ctx;
}
