"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  fetchJsonWithEtag,
  useSmartSync,
  type EtagFetcherState,
} from "../lib/useSmartSync";
import { useUser, type UserAccount } from "./UserContext";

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
  likes: string[];
  comments: FeedComment[];
}

interface FeedContextValue {
  posts: FeedPost[];
  addPost: (
    user: UserAccount,
    input: { title: string; content: string; imageUrl?: string }
  ) => void;
  toggleLike: (postId: number, userSlug: string) => void;
  addComment: (postId: number, user: UserAccount, text: string) => void;
  editPost: (postId: number, title: string, content: string) => void;
  deletePost: (postId: number) => void;
}

const FeedContext = createContext<FeedContextValue | null>(null);

export function FeedProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { currentUser } = useUser();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const etagStateRef = useRef<EtagFetcherState>({ etag: null, inFlight: false });

  const syncFeed = useCallback(async () => {
    const data = await fetchJsonWithEtag<{ posts?: FeedPost[] }>(
      "/api/feed",
      etagStateRef.current
    );
    if (data?.posts) {
      setPosts(data.posts);
    }
  }, []);

  useSmartSync({
    enabled: Boolean(currentUser),
    intervalMs: pathname === "/" ? 15000 : 60000,
    syncFn: syncFeed,
  });

  const addPost = (
    user: UserAccount,
    input: { title: string; content: string; imageUrl?: string }
  ) => {
    fetch("/api/feed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorSlug: user.slug,
        authorName: user.name,
        authorRole: user.role,
        title: input.title,
        content: input.content,
        imageUrl: input.imageUrl,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.post) {
          setPosts((prev) => [data.post, ...prev]);
        }
      })
      .catch(() => {});
  };

  const toggleLike = (postId: number, userSlug: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const alreadyLiked = post.likes.includes(userSlug);
        return {
          ...post,
          likes: alreadyLiked
            ? post.likes.filter((s) => s !== userSlug)
            : [...post.likes, userSlug],
        };
      })
    );

    fetch("/api/feed", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, userSlug }),
    }).catch(() => {});
  };

  const addComment = (postId: number, user: UserAccount, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    fetch("/api/feed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "comment",
        postId,
        authorName: user.name,
        authorRole: user.role,
        text: trimmed,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.comment) {
          setPosts((prev) =>
            prev.map((post) =>
              post.id === postId
                ? { ...post, comments: [...post.comments, data.comment] }
                : post
            )
          );
        }
      })
      .catch(() => {});
  };

  const editPost = (postId: number, title: string, content: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, title, content } : p))
    );
    fetch("/api/feed", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "editPost", postId, title, content }),
    }).catch(() => {});
  };

  const deletePost = (postId: number) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    fetch(`/api/feed?id=${postId}`, { method: "DELETE" }).catch(() => {});
  };

  return (
    <FeedContext.Provider
      value={{ posts, addPost, toggleLike, addComment, editPost, deletePost }}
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
