import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool } from "../../lib/db";
import {
  bumpSyncVersion,
  getResourceEtag,
  jsonWithEtag,
  notModifiedIfMatches,
} from "../../lib/syncVersion";

let chatTableReady = false;

async function ensureChatTable() {
  await ensureDatabaseReady();
  if (chatTableReady) return;
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      sender_slug VARCHAR(120) NOT NULL,
      receiver_slug VARCHAR(120) NOT NULL,
      message TEXT NOT NULL,
      created_at VARCHAR(40) NOT NULL,
      INDEX idx_pair (sender_slug, receiver_slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  chatTableReady = true;
}

export async function GET(req: Request) {
  try {
    const etag = getResourceEtag("chat");
    const notModified = notModifiedIfMatches(req, etag);
    if (notModified) return notModified;

    await ensureChatTable();
    const pool = getPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT id, sender_slug, receiver_slug, message, created_at FROM chat_messages ORDER BY id ASC"
    );

    return jsonWithEtag(
      {
        messages: rows.map((r) => ({
          id: Number(r.id),
          senderSlug: String(r.sender_slug),
          receiverSlug: String(r.receiver_slug),
          message: String(r.message),
          createdAt: String(r.created_at),
        })),
      },
      etag
    );
  } catch (err) {
    console.error("GET /api/chat error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureChatTable();
    const pool = getPool();
    const body = await req.json();

    const senderSlug = String(body.senderSlug || "").trim();
    const receiverSlug = String(body.receiverSlug || "").trim();
    const message = String(body.message || "").trim();

    if (!senderSlug || !receiverSlug || !message) {
      return NextResponse.json(
        { ok: false, error: "Data pesan tidak lengkap." },
        { status: 400 }
      );
    }

    const now = new Date();
    const createdAt = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;

    const [res] = await pool.query<mysql.ResultSetHeader>(
      "INSERT INTO chat_messages (sender_slug, receiver_slug, message, created_at) VALUES (?, ?, ?, ?)",
      [senderSlug, receiverSlug, message, createdAt]
    );
    bumpSyncVersion("chat");

    return NextResponse.json({
      ok: true,
      chatMessage: {
        id: res.insertId,
        senderSlug,
        receiverSlug,
        message,
        createdAt,
      },
    });
  } catch (err) {
    console.error("POST /api/chat error:", err);
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan pesan ke database." },
      { status: 500 }
    );
  }
}
