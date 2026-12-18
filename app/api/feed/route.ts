import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool } from "../../lib/db";
import {
  bumpSyncVersion,
  getResourceEtag,
  jsonWithEtag,
  notModifiedIfMatches,
} from "../../lib/syncVersion";

export async function GET(req: Request) {
  try {
    const etag = getResourceEtag("feed");
    const notModified = notModifiedIfMatches(req, etag);
    if (notModified) return notModified;

    await ensureDatabaseReady();
    const pool = getPool();

    const [postRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM feed_posts ORDER BY id DESC"
    );
    const [commentRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM feed_comments ORDER BY id ASC"
    );

    const commentsByPost: Record<
      number,
      { id: number; authorName: string; authorRole: string; text: string; createdAt: string }[]
    > = {};

    for (const c of commentRows) {
      const pid = Number(c.post_id);
      if (!commentsByPost[pid]) commentsByPost[pid] = [];
      commentsByPost[pid].push({
        id: Number(c.id),
        authorName: String(c.author_name),
        authorRole: String(c.author_role),
        text: String(c.text),
        createdAt: String(c.created_at),
      });
    }

    const posts = postRows.map((p) => {
      let likes: string[] = [];
      try {
        likes = JSON.parse(String(p.likes_json || "[]"));
      } catch {
        likes = [];
      }
      return {
        id: Number(p.id),
        authorSlug: String(p.author_slug),
        authorName: String(p.author_name),
        authorRole: String(p.author_role),
        title: String(p.title || ""),
        content: String(p.content || ""),
        imageUrl: p.image_url ? String(p.image_url) : undefined,
        createdAt: String(p.created_at),
        likes,
        comments: commentsByPost[Number(p.id)] ?? [],
      };
    });

    return jsonWithEtag({ posts }, etag);
  } catch (err) {
    console.error("GET /api/feed error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    if (body.action === "comment") {
      const postId = Number(body.postId);
      const [res] = await pool.query<mysql.ResultSetHeader>(
        "INSERT INTO feed_comments (post_id, author_name, author_role, text, created_at) VALUES (?, ?, ?, ?, ?)",
        [
          postId,
          String(body.authorName),
          String(body.authorRole),
          String(body.text),
          timeStr,
        ]
      );
      bumpSyncVersion("feed");
      return NextResponse.json({
        ok: true,
        comment: {
          id: res.insertId,
          authorName: String(body.authorName),
          authorRole: String(body.authorRole),
          text: String(body.text),
          createdAt: timeStr,
        },
      });
    }

    const createdAt = `Baru saja • ${timeStr}`;
    const [res] = await pool.query<mysql.ResultSetHeader>(
      `INSERT INTO feed_posts (author_slug, author_name, author_role, title, content, image_url, created_at, likes_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, '[]')`,
      [
        String(body.authorSlug),
        String(body.authorName),
        String(body.authorRole),
        String(body.title || ""),
        String(body.content || ""),
        body.imageUrl ? String(body.imageUrl) : null,
        createdAt,
      ]
    );
    bumpSyncVersion("feed");

    return NextResponse.json({
      ok: true,
      post: {
        id: res.insertId,
        authorSlug: String(body.authorSlug),
        authorName: String(body.authorName),
        authorRole: String(body.authorRole),
        title: String(body.title || ""),
        content: String(body.content || ""),
        imageUrl: body.imageUrl ? String(body.imageUrl) : undefined,
        createdAt,
        likes: [],
        comments: [],
      },
    });
  } catch (err) {
    console.error("POST /api/feed error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();
    const postId = Number(body.postId);

    if (body.action === "editPost") {
      await pool.query(
        "UPDATE feed_posts SET title = ?, content = ? WHERE id = ?",
        [String(body.title || ""), String(body.content || ""), postId]
      );
      bumpSyncVersion("feed");
      return NextResponse.json({ ok: true });
    }

    const userSlug = String(body.userSlug);

    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT likes_json FROM feed_posts WHERE id = ?",
      [postId]
    );
    if (rows.length === 0) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }
    let likes: string[] = [];
    try {
      likes = JSON.parse(String(rows[0].likes_json || "[]"));
    } catch {
      likes = [];
    }
    const nextLikes = likes.includes(userSlug)
      ? likes.filter((s) => s !== userSlug)
      : [...likes, userSlug];

    await pool.query("UPDATE feed_posts SET likes_json = ? WHERE id = ?", [
      JSON.stringify(nextLikes),
      postId,
    ]);
    bumpSyncVersion("feed");

    return NextResponse.json({ ok: true, likes: nextLikes });
  } catch (err) {
    console.error("PATCH /api/feed error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    await pool.query("DELETE FROM feed_comments WHERE post_id = ?", [id]);
    await pool.query("DELETE FROM feed_posts WHERE id = ?", [id]);
    bumpSyncVersion("feed");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/feed error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
