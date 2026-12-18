import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { getPool } from "../../lib/db";
import { ensureNotificationsTables } from "../../lib/notifications";
import {
  bumpSyncVersion,
  getResourceEtag,
  jsonWithEtag,
  notModifiedIfMatches,
} from "../../lib/syncVersion";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userSlug = String(searchParams.get("userSlug") || "").trim();

    if (!userSlug) {
      return NextResponse.json({ notifications: [] });
    }

    const etag = getResourceEtag("notifications", userSlug);
    const notModified = notModifiedIfMatches(req, etag);
    if (notModified) return notModified;

    await ensureNotificationsTables();
    const pool = getPool();

    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT n.id, n.recipient_slug, n.actor_slug, n.type, n.title, n.message, n.href, n.created_at,
              CASE WHEN r.notification_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
       FROM notifications n
       LEFT JOIN notification_reads r
         ON r.notification_id = n.id AND r.user_slug = ?
       LEFT JOIN notification_deletes d
         ON d.notification_id = n.id AND d.user_slug = ?
       WHERE (n.recipient_slug = ? OR n.recipient_slug = 'all')
         AND n.actor_slug <> ?
         AND d.notification_id IS NULL
       ORDER BY n.id DESC
       LIMIT 40`,
      [userSlug, userSlug, userSlug, userSlug]
    );

    return jsonWithEtag(
      {
        notifications: rows.map((row) => ({
          id: Number(row.id),
          recipientSlug: String(row.recipient_slug),
          actorSlug: String(row.actor_slug || ""),
          type: String(row.type),
          title: String(row.title),
          message: String(row.message),
          href: String(row.href),
          createdAt: String(row.created_at),
          isRead: Number(row.is_read) === 1,
        })),
      },
      etag
    );
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureNotificationsTables();
    const pool = getPool();
    const body = await req.json();

    const userSlug = String(body.userSlug || "").trim();
    if (!userSlug) {
      return NextResponse.json(
        { ok: false, error: "userSlug wajib diisi." },
        { status: 400 }
      );
    }

    if (body.action === "markRead") {
      const notificationId = Number(body.notificationId);
      if (notificationId > 0) {
        await pool.query(
          "INSERT IGNORE INTO notification_reads (user_slug, notification_id) VALUES (?, ?)",
          [userSlug, notificationId]
        );
        bumpSyncVersion("notifications");
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === "markAllRead") {
      await pool.query(
        `INSERT IGNORE INTO notification_reads (user_slug, notification_id)
         SELECT ?, id
         FROM notifications
         WHERE (recipient_slug = ? OR recipient_slug = 'all')
           AND actor_slug <> ?`,
        [userSlug, userSlug, userSlug]
      );
      bumpSyncVersion("notifications");
      return NextResponse.json({ ok: true });
    }

    if (body.action === "delete") {
      const notificationId = Number(body.notificationId);
      if (notificationId > 0) {
        await pool.query(
          "INSERT IGNORE INTO notification_deletes (user_slug, notification_id) VALUES (?, ?)",
          [userSlug, notificationId]
        );
        bumpSyncVersion("notifications");
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === "deleteAll") {
      await pool.query(
        `INSERT IGNORE INTO notification_deletes (user_slug, notification_id)
         SELECT ?, id
         FROM notifications
         WHERE (recipient_slug = ? OR recipient_slug = 'all')
           AND actor_slug <> ?`,
        [userSlug, userSlug, userSlug]
      );
      bumpSyncVersion("notifications");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (err) {
    console.error("POST /api/notifications error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
