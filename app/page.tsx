"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Heart,
  MessageCircle,
  Plus,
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
  type WheelEvent,
} from "react";
import ActionMenu from "./components/ActionMenu";
import UserAvatar from "./components/UserAvatar";
import { useFeed } from "./context/FeedContext";
import { useUser } from "./context/UserContext";
import { compressImageFile } from "./lib/localStore";

function renderCroppedFeedImage(
  src: string,
  zoom: number,
  offsetX: number,
  offsetY: number,
  previewWidth: number,
  previewHeight: number
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const outW = 960;
      const outH = 540;
      const ratioX = outW / Math.max(1, previewWidth);
      const ratioY = outH / Math.max(1, previewHeight);

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(src);
        return;
      }

      const baseScale = Math.max(outW / img.width, outH / img.height);
      const scale = baseScale * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (outW - drawW) / 2 + offsetX * ratioX;
      const dy = (outH - drawH) / 2 + offsetY * ratioY;

      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, dx, dy, drawW, drawH);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

export default function Home() {
  const { users, currentUser } = useUser();
  const { posts, addPost, toggleLike, addComment, editPost, deletePost } =
    useFeed();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [imgZoom, setImgZoom] = useState(1);
  const [imgOffset, setImgOffset] = useState({ x: 0, y: 0 });
  const [showComposer, setShowComposer] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({});
  const [openComments, setOpenComments] = useState<Record<number, boolean>>({});
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerX: number;
    pointerY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const toggleComments = (postId: number) => {
    setOpenComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const clampOffset = (val: number) => Math.max(-220, Math.min(220, val));

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
      setImgZoom(1);
      setImgOffset({ x: 0, y: 0 });
    } catch {
      // ignore invalid image
    }
    e.target.value = "";
  };

  const handlePreviewPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: imgOffset.x,
      startY: imgOffset.y,
    };
  };

  const handlePreviewPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.pointerX;
    const dy = e.clientY - dragRef.current.pointerY;
    setImgOffset({
      x: clampOffset(Math.round(dragRef.current.startX + dx)),
      y: clampOffset(Math.round(dragRef.current.startY + dy)),
    });
  };

  const handlePreviewPointerUp = () => {
    dragRef.current = null;
  };

  const handlePreviewWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setImgZoom((z) =>
      Math.max(1, Math.min(3, Number((z + delta).toFixed(1))))
    );
  };

  const handlePublish = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!content.trim() && !title.trim() && !imageUrl) return;

    let finalImage = imageUrl;
    if (imageUrl && (imgZoom !== 1 || imgOffset.x !== 0 || imgOffset.y !== 0)) {
      const rect = previewBoxRef.current?.getBoundingClientRect();
      finalImage = await renderCroppedFeedImage(
        imageUrl,
        imgZoom,
        imgOffset.x,
        imgOffset.y,
        rect?.width ?? 560,
        rect?.height ?? 256
      );
    }

    addPost(currentUser, { title, content, imageUrl: finalImage });
    setTitle("");
    setContent("");
    setImageUrl(undefined);
    setImgZoom(1);
    setImgOffset({ x: 0, y: 0 });
    setShowComposer(false);
  };

  const handleCommentSubmit = (e: FormEvent<HTMLFormElement>, postId: number) => {
    e.preventDefault();
    if (!currentUser) return;
    const text = commentInputs[postId] ?? "";
    if (!text.trim()) return;

    addComment(postId, currentUser, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
  };

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="mb-2 inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
            Beranda Tim
          </span>
          <h1 className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
            Berita & Status Tim
          </h1>
        </div>

        {currentUser && (
          <Link
            href="/profil"
            className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-zinc-900/70 px-3.5 py-2 backdrop-blur-xl transition hover:border-white/20"
          >
            <UserAvatar
              src={currentUser.avatarUrl}
              alt={currentUser.name}
              sizeClass="h-8 w-8"
              iconClass="h-4 w-4"
            />
            <div className="text-xs">
              <p className="font-semibold text-white">{currentUser.name}</p>
              <p className="text-cyan-400">{currentUser.role}</p>
            </div>
          </Link>
        )}
      </div>

      {/* Composer Upload Berita / Status (muncul saat tombol + diklik) */}
      {currentUser ? (
        <div className="mb-8">
          {!showComposer ? (
            <button
              type="button"
              onClick={() => setShowComposer(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-dashed border-indigo-400/40 bg-zinc-900/60 px-5 py-4 text-sm font-semibold text-zinc-200 backdrop-blur-xl transition hover:border-cyan-400/60 hover:bg-zinc-900/80 hover:text-white"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/30">
                <Plus className="h-4 w-4" />
              </span>
              <span>Tambah Berita / Status</span>
            </button>
          ) : (
            <form
              onSubmit={handlePublish}
              className="rounded-2xl border border-white/10 bg-zinc-900/75 p-5 shadow-lg backdrop-blur-xl"
            >
              <div className="mb-3 flex items-center gap-3">
                <UserAvatar
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  sizeClass="h-9 w-9"
                  iconClass="h-5 w-5"
                />
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Judul berita / pengumuman (opsional)..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/70 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                />
              </div>

              <textarea
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={`Apa berita atau status terbaru Anda, ${currentUser.name}?`}
                className="w-full resize-none rounded-xl border border-white/10 bg-zinc-950/70 px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
              />

              {imageUrl && (
                <div className="mt-3 space-y-2.5 rounded-xl border border-white/10 bg-zinc-950/70 p-3">
                  <div
                    ref={previewBoxRef}
                    onPointerDown={handlePreviewPointerDown}
                    onPointerMove={handlePreviewPointerMove}
                    onPointerUp={handlePreviewPointerUp}
                    onPointerCancel={handlePreviewPointerUp}
                    onWheel={handlePreviewWheel}
                    title="Geser dengan mouse/tangan atau scroll untuk zoom"
                    className="relative h-64 w-full cursor-grab touch-none overflow-hidden rounded-xl border border-white/10 bg-zinc-950 active:cursor-grabbing"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt="Preview upload"
                      draggable={false}
                      className="pointer-events-none h-full w-full select-none object-cover"
                      style={{
                        transform: `translate(${imgOffset.x}px, ${imgOffset.y}px) scale(${imgZoom})`,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl(undefined);
                        setImgZoom(1);
                        setImgOffset({ x: 0, y: 0 });
                      }}
                      className="absolute right-2 top-2 cursor-pointer rounded-lg bg-black/75 px-2.5 py-1 text-xs text-white hover:bg-black"
                    >
                      Hapus Foto
                    </button>
                  </div>

                  {/* Kontrol Zoom & Geser */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setImgZoom((z) =>
                            Math.max(1, Number((z - 0.1).toFixed(1)))
                          )
                        }
                        title="Zoom Out"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ZoomOut className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.1}
                        value={imgZoom}
                        onChange={(e) => setImgZoom(Number(e.target.value))}
                        className="w-24 accent-cyan-400 sm:w-32"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImgZoom((z) =>
                            Math.min(3, Number((z + 0.1).toFixed(1)))
                          )
                        }
                        title="Zoom In"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono text-[11px] text-cyan-300">
                        {imgZoom.toFixed(1)}x
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setImgOffset((p) => ({
                            ...p,
                            x: clampOffset(p.x - 10),
                          }))
                        }
                        title="Geser Kiri"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setImgOffset((p) => ({
                            ...p,
                            y: clampOffset(p.y - 10),
                          }))
                        }
                        title="Geser Atas"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setImgOffset((p) => ({
                            ...p,
                            y: clampOffset(p.y + 10),
                          }))
                        }
                        title="Geser Bawah"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setImgOffset((p) => ({
                            ...p,
                            x: clampOffset(p.x + 10),
                          }))
                        }
                        title="Geser Kanan"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setImgZoom(1);
                          setImgOffset({ x: 0, y: 0 });
                        }}
                        className="cursor-pointer rounded-lg px-2 py-1 text-[11px] text-cyan-400 hover:bg-white/5"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white">
                  <Camera className="h-3.5 w-3.5" />
                  <span>Upload Foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowComposer(false);
                      setTitle("");
                      setContent("");
                      setImageUrl(undefined);
                    }}
                    className="cursor-pointer rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:opacity-90"
                  >
                    Upload Status
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="mb-8 rounded-2xl border border-white/10 bg-zinc-900/70 p-5 text-center backdrop-blur-xl">
          <p className="text-sm text-zinc-300">
            Silakan login terlebih dahulu untuk meng-upload berita, memberi like, dan berkomentar.
          </p>
          <Link
            href="/login"
            className="mt-3 inline-block rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-2 text-xs font-semibold text-white"
          >
            Masuk ke Akun
          </Link>
        </div>
      )}

      {/* Feed Berita & Status */}
      <div className="space-y-5">
        {posts.map((post) => {
          const authorAvatar = users.find(
            (u) => u.slug === post.authorSlug
          )?.avatarUrl;
          const isLiked = currentUser
            ? post.likes.includes(currentUser.slug)
            : false;
          const canDelete =
            currentUser &&
            (currentUser.slug === post.authorSlug ||
              currentUser.role === "Manager");

          return (
            <article
              key={post.id}
              className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 backdrop-blur-xl transition hover:border-white/15"
            >
              {/* Post Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    src={authorAvatar}
                    alt={post.authorName}
                    sizeClass="h-10 w-10"
                    iconClass="h-5 w-5"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">
                        {post.authorName}
                      </span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                        {post.authorRole}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">{post.createdAt}</p>
                  </div>
                </div>

                {canDelete && (
                  <ActionMenu
                    onEdit={() => {
                      setEditingPostId(post.id);
                      setEditTitle(post.title);
                      setEditContent(post.content);
                    }}
                    onDelete={() => deletePost(post.id)}
                  />
                )}
              </div>

              {/* Post Body (or Inline Edit) */}
              {editingPostId === post.id ? (
                <div className="mt-4 space-y-2.5">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Judul berita (opsional)..."
                    className="w-full rounded-xl border border-white/10 bg-zinc-950/75 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-400/70"
                  />
                  <textarea
                    rows={3}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full resize-none rounded-xl border border-white/10 bg-zinc-950/75 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-400/70"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPostId(null)}
                      className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        editPost(post.id, editTitle.trim(), editContent.trim());
                        setEditingPostId(null);
                      }}
                      className="cursor-pointer rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {post.title && (
                    <h2 className="mt-4 text-base font-semibold text-white">
                      {post.title}
                    </h2>
                  )}
                  {post.content && (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-200">
                      {post.content}
                    </p>
                  )}
                </>
              )}
              {post.imageUrl && (
                <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.imageUrl}
                    alt={post.title || "Post media"}
                    className="max-h-96 w-full bg-zinc-950/60 object-contain"
                  />
                </div>
              )}

              {/* Like & Comment Status Bar */}
              <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3">
                <button
                  type="button"
                  disabled={!currentUser}
                  onClick={() => currentUser && toggleLike(post.id, currentUser.slug)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    isLiked
                      ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                      : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${isLiked ? "fill-current" : ""}`}
                  />
                  <span>{post.likes.length} Like</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleComments(post.id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition ${
                    openComments[post.id]
                      ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-300"
                      : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{post.comments.length} Comment</span>
                </button>
              </div>

              {/* Comments List & Form (hanya tampil jika Comment diklik) */}
              {openComments[post.id] && (
                <div className="mt-4 space-y-2.5 border-t border-white/5 pt-3">
                  {post.comments.length === 0 ? (
                    <p className="text-xs text-zinc-500">
                      Belum ada komentar.
                    </p>
                  ) : (
                    post.comments.map((c) => {
                      const commentAvatar = users.find(
                        (u) => u.name === c.authorName
                      )?.avatarUrl;
                      return (
                        <div
                          key={c.id}
                          className="flex items-start gap-2.5 rounded-xl border border-white/5 bg-zinc-950/60 px-3.5 py-2.5 text-xs"
                        >
                          <UserAvatar
                            src={commentAvatar}
                            alt={c.authorName}
                            sizeClass="h-7 w-7"
                            iconClass="h-3.5 w-3.5"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-white">
                                {c.authorName}{" "}
                                <span className="font-normal text-cyan-400">
                                  ({c.authorRole})
                                </span>
                              </span>
                              <span className="text-[11px] text-zinc-500">
                                {c.createdAt}
                              </span>
                            </div>
                            <p className="mt-1 text-zinc-300">{c.text}</p>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {currentUser && (
                    <form
                      onSubmit={(e) => handleCommentSubmit(e, post.id)}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={commentInputs[post.id] ?? ""}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder={`Tulis komentar sebagai ${currentUser.name}...`}
                        className="flex-1 rounded-xl border border-white/10 bg-zinc-950/70 px-3.5 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-indigo-400/70"
                      />
                      <button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-indigo-500/25 px-4 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/35"
                      >
                        Kirim
                      </button>
                    </form>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
