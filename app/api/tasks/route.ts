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

let deployTaskIdChecked = false;

async function ensureDeployTaskIdColumn() {
  await ensureDatabaseReady();
  if (deployTaskIdChecked) return;
  const pool = getPool();
  const [cols] = await pool.query<mysql.RowDataPacket[]>(
    "SHOW COLUMNS FROM deploy_logs LIKE 'task_id'"
  );
  if (cols.length === 0) {
    await pool.query("ALTER TABLE deploy_logs ADD COLUMN task_id BIGINT NULL");
  }
  deployTaskIdChecked = true;
}

function mapDeployLog(row: mysql.RowDataPacket) {
  return {
    id: Number(row.id),
    taskId: row.task_id != null ? Number(row.task_id) : null,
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

export async function GET(req: Request) {
  try {
    const etag = getResourceEtag("tasks");
    const notModified = notModifiedIfMatches(req, etag);
    if (notModified) return notModified;

    await ensureDeployTaskIdColumn();
    const pool = getPool();

    const [taskRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM tasks ORDER BY id DESC"
    );
    const [logRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT * FROM deploy_logs ORDER BY id DESC"
    );

    const openTaskIds = new Set<number>();
    const openTitleKeys = new Set<string>();
    const closedTitleKeys = new Set<string>();

    const store: Record<string, { request: ReturnType<typeof mapTaskRow>[]; rutin: ReturnType<typeof mapTaskRow>[] }> = {};
    for (const row of taskRows) {
      const slug = String(row.member_slug);
      const type = row.task_type === "rutin" ? "rutin" : "request";
      if (!store[slug]) {
        store[slug] = { request: [], rutin: [] };
      }
      store[slug][type].push(mapTaskRow(row));

      const titleKey = `${type}::${String(row.nama_tugas || "").trim().toLowerCase()}`;
      if (String(row.status) === "Closed") {
        closedTitleKeys.add(titleKey);
      } else {
        openTaskIds.add(Number(row.id));
        openTitleKeys.add(titleKey);
      }
    }

    const activeLogs = logRows
      .filter((row) => {
        if (row.task_id != null) {
          return openTaskIds.has(Number(row.task_id));
        }
        const key = `${row.task_type === "rutin" ? "rutin" : "request"}::${String(
          row.task_title || ""
        )
          .trim()
          .toLowerCase()}`;
        if (closedTitleKeys.has(key) && !openTitleKeys.has(key)) {
          return false;
        }
        return true;
      })
      .map(mapDeployLog);

    return jsonWithEtag(
      {
        store,
        deployLogs: activeLogs,
      },
      etag
    );
  } catch (err) {
    console.error("GET /api/tasks error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureDeployTaskIdColumn();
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
        `INSERT INTO deploy_logs (task_id, task_title, task_type, from_name, from_role, to_name, to_role, deployed_by_name, deployed_by_role, deployed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          taskId,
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
      bumpSyncVersion("tasks");

      const actorSlug = String(body.actorSlug || "").trim();
      if (toSlug && toSlug !== actorSlug) {
        const typeLabel = body.type === "rutin" ? "Rutin" : "Request";
        await createNotification({
          recipientSlug: toSlug,
          actorSlug,
          type: "deploy",
          title: "Deploy Tugas Baru",
          message: `${String(body.deployedByName)} (${String(body.deployedByRole)}) men-deploy tugas ${typeLabel}: "${String(body.taskTitle)}" kepada Anda`,
          href: `/tim/${toSlug}/${body.type === "rutin" ? "tugas-rutin" : "tugas-request"}`,
        }).catch((e) => console.error("deploy notif error:", e));
      }

      return NextResponse.json({
        ok: true,
        log: {
          id: logRes.insertId,
          taskId,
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

    const memberSlug = String(body.memberSlug);
    const taskType = String(body.type);
    const namaTugas = String(body.namaTugas || "");
    const actorSlug = String(body.actorSlug || "").trim();
    const actorName = String(body.actorName || "").trim();
    const actorRole = String(body.actorRole || "").trim();

    // Create new task
    const [res] = await pool.query<mysql.ResultSetHeader>(
      `INSERT INTO tasks (member_slug, task_type, status, nama_tugas, sifat_pekerjaan, requester, requested_date, deadline_date, work_time_minutes, actual_achieved_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        memberSlug,
        taskType,
        String(body.status || "Open"),
        namaTugas,
        String(body.sifatPekerjaan || "Penting + Mendesak"),
        String(body.requester || "Other"),
        String(body.requestedDate || ""),
        String(body.deadlineDate || ""),
        Number(body.workTimeMinutes || 0),
        String(body.actualAchievedDate || ""),
      ]
    );
    bumpSyncVersion("tasks");

    if (memberSlug && actorSlug !== memberSlug) {
      const typeLabel = taskType === "rutin" ? "Rutin" : "Request";
      const senderLabel = actorName
        ? `${actorName}${actorRole ? ` (${actorRole})` : ""}`
        : "Seseorang";
      await createNotification({
        recipientSlug: memberSlug,
        actorSlug,
        type: "task",
        title: "Tugas Baru Ditambahkan",
        message: `${senderLabel} menambahkan tugas ${typeLabel} untuk Anda: "${namaTugas}"`,
        href: `/tim/${memberSlug}/${taskType === "rutin" ? "tugas-rutin" : "tugas-request"}`,
      }).catch((e) => console.error("task notif error:", e));
    }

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
    bumpSyncVersion("tasks");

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
    bumpSyncVersion("tasks");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/tasks error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
