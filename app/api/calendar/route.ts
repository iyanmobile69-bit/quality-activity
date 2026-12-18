import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool } from "../../lib/db";
import { createNotification } from "../../lib/notifications";
import {
  bumpSyncVersion,
  getResourceEtag,
  jsonWithEtag,
  notModifiedIfMatches,
} from "../../lib/syncVersion";

export async function GET(req: Request) {
  try {
    const etag = getResourceEtag("calendar");
    const notModified = notModifiedIfMatches(req, etag);
    if (notModified) return notModified;

    await ensureDatabaseReady();
    const pool = getPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM calendar_events ORDER BY id ASC"
    );
    return jsonWithEtag(
      {
        events: rows.map((r) => ({
          id: Number(r.id),
          date: String(r.event_date),
          title: String(r.title),
          time: String(r.event_time),
          location: String(r.location),
        })),
      },
      etag
    );
  } catch (err) {
    console.error("GET /api/calendar error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();

    const eventDate = String(body.date);
    const title = String(body.title);
    const eventTime = String(body.time || "Sepanjang hari");
    const location = String(body.location || "-");
    const actorSlug = String(body.actorSlug || "").trim();
    const actorName = String(body.actorName || "").trim();
    const actorRole = String(body.actorRole || "").trim();

    const [res] = await pool.query<mysql.ResultSetHeader>(
      "INSERT INTO calendar_events (event_date, title, event_time, location) VALUES (?, ?, ?, ?)",
      [eventDate, title, eventTime, location]
    );
    bumpSyncVersion("calendar");

    const senderLabel = actorName
      ? `${actorName}${actorRole ? ` (${actorRole})` : ""}`
      : "Admin";
    await createNotification({
      recipientSlug: "all",
      actorSlug,
      type: "calendar",
      title: "Event Kalender Baru",
      message: `${senderLabel} menambahkan event "${title}" pada ${eventDate} (${eventTime})`,
      href: "/kalender-kegiatan",
    }).catch((e) => console.error("calendar notif error:", e));

    return NextResponse.json({
      ok: true,
      event: {
        id: res.insertId,
        date: eventDate,
        title,
        time: eventTime,
        location,
      },
    });
  } catch (err) {
    console.error("POST /api/calendar error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();
    const id = Number(body.id);
    await pool.query(
      "UPDATE calendar_events SET title = ?, event_time = ?, location = ? WHERE id = ?",
      [
        String(body.title || ""),
        String(body.time || "Sepanjang hari"),
        String(body.location || "-"),
        id,
      ]
    );
    bumpSyncVersion("calendar");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/calendar error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    await pool.query("DELETE FROM calendar_events WHERE id = ?", [id]);
    bumpSyncVersion("calendar");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/calendar error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
