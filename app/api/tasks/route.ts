import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool } from "../../lib/db";

function mapTaskRow(row: mysql.RowDataPacket) {
  return {
    id: Number(row.id),
    status: String(row.status),
    namaTugas: String(row.nama_tugas),
    sifatPekerjaan: String(row.sifat_pekerjaan),
    requester: String(row.requester),
    requestedDate: String(row.requested_date || ""),
    deadlineDate: String(row.deadline_date || ""),
    workTimeMinutes: Number(row.work_time_minutes || 0),
    actualAchievedDate: String(row.actual_achieved_date || ""),
  };
}

function mapDeployLog(row: mysql.RowDataPacket) {
  return {
    id: Number(row.id),
    taskTitle: String(row.task_title),
    taskType: String(row.task_type),
    fromName: String(row.from_name),
    fromRole: String(row.from_role),
    toName: String(row.to_name),
    toRole: String(row.to_role),
    deployedByName: String(row.deployed_by_name),
    deployedByRole: String(row.deployed_by_role),
    deployedAt: String(row.deployed_at),
  };
}

export async function GET() {
  try {
    await ensureDatabaseReady();
    const pool = getPool();

    const [taskRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM tasks ORDER BY id DESC"
    );
    const [logRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM deploy_logs ORDER BY id DESC"
    );

    const store: Record<string, { request: ReturnType<typeof mapTaskRow>[]; rutin: ReturnType<typeof mapTaskRow>[] }> = {};
    for (const row of taskRows) {
      const slug = String(row.member_slug);
      const type = row.task_type === "rutin" ? "rutin" : "request";
      if (!store[slug]) {
        store[slug] = { request: [], rutin: [] };
      }
      store[slug][type].push(mapTaskRow(row));
    }

    return NextResponse.json({
      store,
      deployLogs: logRows.map(mapDeployLog),
    });
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();

    if (body.action === "deploy") {
      const taskId = Number(body.taskId);
      const toSlug = String(body.toSlug);
      await pool.query("UPDATE tasks SET member_slug = ? WHERE id = ?", [
        toSlug,
        taskId,
      ]);

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      const deployedAt = `Hari ini • ${timeStr}`;

      const [logRes] = await pool.query<mysql.ResultSetHeader>(
        `INSERT INTO deploy_logs (task_title, task_type, from_name, from_role, to_name, to_role, deployed_by_name, deployed_by_role, deployed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(body.taskTitle),
          String(body.type),
          String(body.fromName),
          String(body.fromRole),
          String(body.toName),
          String(body.toRole),
          String(body.deployedByName),
          String(body.deployedByRole),
          deployedAt,
        ]
      );

      return NextResponse.json({
        ok: true,
        log: {
          id: logRes.insertId,
          taskTitle: String(body.taskTitle),
          taskType: String(body.type),
          fromName: String(body.fromName),
          fromRole: String(body.fromRole),
          toName: String(body.toName),
          toRole: String(body.toRole),
          deployedByName: String(body.deployedByName),
          deployedByRole: String(body.deployedByRole),
          deployedAt,
        },
      });
    }

    // Create new task
    const [res] = await pool.query<mysql.ResultSetHeader>(
      `INSERT INTO tasks (member_slug, task_type, status, nama_tugas, sifat_pekerjaan, requester, requested_date, deadline_date, work_time_minutes, actual_achieved_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(body.memberSlug),
        String(body.type),
        String(body.status || "Open"),
        String(body.namaTugas || ""),
        String(body.sifatPekerjaan || "Penting + Mendesak"),
        String(body.requester || "Other"),
        String(body.requestedDate || ""),
        String(body.deadlineDate || ""),
        Number(body.workTimeMinutes || 0),
        String(body.actualAchievedDate || ""),
      ]
    );

    return NextResponse.json({ ok: true, id: res.insertId });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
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
      `UPDATE tasks
       SET status = ?, nama_tugas = ?, sifat_pekerjaan = ?, requester = ?, requested_date = ?, deadline_date = ?, work_time_minutes = ?, actual_achieved_date = ?
       WHERE id = ?`,
      [
        String(body.status),
        String(body.namaTugas),
        String(body.sifatPekerjaan),
        String(body.requester),
        String(body.requestedDate || ""),
        String(body.deadlineDate || ""),
        Number(body.workTimeMinutes || 0),
        String(body.actualAchievedDate || ""),
        id,
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/tasks error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    await pool.query("DELETE FROM tasks WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/tasks error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
