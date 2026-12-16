import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool } from "../../lib/db";

export async function GET() {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM calendar_events ORDER BY id ASC"
    );
    return NextResponse.json({
      events: rows.map((r) => ({
        id: Number(r.id),
        date: String(r.event_date),
        title: String(r.title),
        time: String(r.event_time),
        location: String(r.location),
      })),
    });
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

    const [res] = await pool.query<mysql.ResultSetHeader>(
      "INSERT INTO calendar_events (event_date, title, event_time, location) VALUES (?, ?, ?, ?)",
      [
        String(body.date),
        String(body.title),
        String(body.time || "Sepanjang hari"),
        String(body.location || "-"),
      ]
    );

    return NextResponse.json({
      ok: true,
      event: {
        id: res.insertId,
        date: String(body.date),
        title: String(body.title),
        time: String(body.time || "Sepanjang hari"),
        location: String(body.location || "-"),
      },
    });
  } catch (err) {
    console.error("POST /api/calendar error:", err);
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
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/calendar error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
