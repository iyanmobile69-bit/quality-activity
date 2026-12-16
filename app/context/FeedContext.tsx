"use client";

import {
  createContext,
  useContext,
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
import type { UserAccount } from "./UserContext";

export interface FeedComment {
  id: number;
  authorName: string;
  authorRole: string;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: number;
  authorSlug: string;
  authorName: string;
  authorRole: string;
  title: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
  likes: string[]; // user slugs
  comments: FeedComment[];
}

const initialPosts: FeedPost[] = [
  {
    id: 1,
    authorSlug: "akrimni",
    authorName: "Akrimni",
    authorRole: "Manager",
    title: "Update Target Mingguan Tim",
    content:
      "Halo semuanya, jangan lupa cek Tugas Request dan Tugas Rutin masing-masing hari ini ya. Jika ada kendala, silakan diskusikan di kolom komentar.",
    createdAt: "16 Des 2026 • 09:00",
    likes: ["akrimni", "dendi", "angga"],
    comments: [
      {
        id: 101,
        authorName: "Angga",
        authorRole: "Staf",
        text: "Siap Pak, tugas request sudah saya cek dan sedang dikerjakan.",
        createdAt: "09:15",
      },
    ],
  },
  {
    id: 2,
    authorSlug: "talahudin",
    authorName: "Talahudin",
    authorRole: "Supervisor",
    title: "Koordinasi Jadwal Evaluasi",
    content:
      "Jadwal evaluasi mingguan sudah tercatat di Kalender Kegiatan. Pastikan laporan pekerjaan sudah berstatus Closed sebelum pukul 17:00.",
    createdAt: "16 Des 2026 • 13:30",
    likes: ["talahudin", "budi-s"],
    comments: [],
  },
];

const FEED_KEY = "qa_feed_posts_v1";

function getFeedSnapshot() {
  return getLocalSnapshot(FEED_KEY);
}

interface FeedContextValue {
  posts: FeedPost[];
  addPost: (
    user: UserAccount,
    input: { title: string; content: string; imageUrl?: string }
  ) => void;
  toggleLike: (postId: number, userSlug: string) => void;
  addComment: (postId: number, user: UserAccount, text: string) => void;
  deletePost: (postId: number) => void;
}

const FeedContext = createContext<FeedContextValue | null>(null);

export function FeedProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(
    subscribeLocalStore,
    getFeedSnapshot,
    getServerSnapshotNull
  );
  const posts = parseLocalJson<FeedPost[]>(raw, initialPosts);

  const addPost = (
    user: UserAccount,
    input: { title: string; content: string; imageUrl?: string }
  ) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const newPost: FeedPost = {
      id: Date.now(),
      authorSlug: user.slug,
      authorName: user.name,
      authorRole: user.role,
      title: input.title.trim(),
      content: input.content.trim(),
      imageUrl: input.imageUrl,
      createdAt: `Baru saja • ${timeStr}`,
      likes: [],
      comments: [],
    };
    writeLocalStore(FEED_KEY, [newPost, ...posts]);
  };

  const toggleLike = (postId: number, userSlug: string) => {
    const next = posts.map((post) => {
      if (post.id !== postId) return post;
      const alreadyLiked = post.likes.includes(userSlug);
      return {
        ...post,
        likes: alreadyLiked
          ? post.likes.filter((s) => s !== userSlug)
          : [...post.likes, userSlug],
      };
    });
    writeLocalStore(FEED_KEY, next);
  };

  const addComment = (postId: number, user: UserAccount, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const next = posts.map((post) => {
      if (post.id !== postId) return post;
      return {
        ...post,
        comments: [
          ...post.comments,
          {
            id: Date.now(),
            authorName: user.name,
            authorRole: user.role,
            text: trimmed,
            createdAt: timeStr,
          },
        ],
      };
    });
    writeLocalStore(FEED_KEY, next);
  };

  const deletePost = (postId: number) => {
    writeLocalStore(
      FEED_KEY,
      posts.filter((p) => p.id !== postId)
    );
  };

  return (
    <FeedContext.Provider
      value={{ posts, addPost, toggleLike, addComment, deletePost }}
    >
      {children}
    </FeedContext.Provider>
  );
}

export function useFeed() {
  const ctx = useContext(FeedContext);
  if (!ctx) {
    throw new Error("useFeed must be used inside FeedProvider");
  }
  return ctx;
}
