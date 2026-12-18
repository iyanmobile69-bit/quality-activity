import type mysql from "mysql2/promise";
import { NextResponse } from "next/server";
import { ensureDatabaseReady, getPool } from "../../lib/db";
import {
  bumpSyncVersion,
  getResourceEtag,
  jsonWithEtag,
  notModifiedIfMatches,
} from "../../lib/syncVersion";

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function mapPublicUserRow(row: mysql.RowDataPacket) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
  };
}

function mapUserRow(row: mysql.RowDataPacket) {
  return {
    ...mapPublicUserRow(row),
    password: String(row.password),
  };
}

export async function GET(req: Request) {
  try {
    const etag = getResourceEtag("users");
    const notModified = notModifiedIfMatches(req, etag);
    if (notModified) return notModified;

    await ensureDatabaseReady();
    const pool = getPool();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT id, slug, name, email, role, avatar_url FROM users ORDER BY id ASC"
    );
    return jsonWithEtag({ users: rows.map(mapPublicUserRow) }, etag);
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();

    if (body.action === "login") {
      const exactInput = String(body.username || "").trim();
      const password = String(body.password || "");
      if (password.length < 6) {
        return NextResponse.json(
          { ok: false, message: "Password minimal 6 karakter." },
          { status: 400 }
        );
      }

      const [rows] = await pool.query<mysql.RowDataPacket[]>(
        "SELECT id, slug, name, email, role, password, avatar_url FROM users"
      );
      const userByName = rows
        .map(mapUserRow)
        .find((u) => u.name === exactInput || u.email === exactInput);

      if (!userByName) {
        return NextResponse.json(
          { ok: false, message: "Username tidak ditemukan." },
          { status: 404 }
        );
      }
      if (userByName.password !== password) {
        return NextResponse.json(
          { ok: false, message: "Password salah, silahkan coba lagi." },
          { status: 401 }
        );
      }

      return NextResponse.json({
        ok: true,
        message: `Berhasil masuk sebagai ${userByName.name} (${userByName.role}).`,
        user: userByName,
      });
    }

    // Add user
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const role = String(body.role || "Staf");
    const pwd = String(body.password || "123456").trim() || "123456";

    if (!name || !email) {
      return NextResponse.json(
        { ok: false, message: "Nama dan email wajib diisi." },
        { status: 400 }
      );
    }
    if (pwd.length < 6) {
      return NextResponse.json(
        { ok: false, message: "Password minimal 6 karakter." },
        { status: 400 }
      );
    }

    const [existing] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT id, slug FROM users WHERE LOWER(email) = ?",
      [email]
    );
    if (existing.length > 0) {
      return NextResponse.json(
        { ok: false, message: "Email sudah terdaftar." },
        { status: 409 }
      );
    }

    const baseSlug = toSlug(name) || `user-${Date.now()}`;
    const [slugRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT id FROM users WHERE slug = ?",
      [baseSlug]
    );
    const slug = slugRows.length > 0 ? `${baseSlug}-${Date.now()}` : baseSlug;

    const [res] = await pool.query<mysql.ResultSetHeader>(
      "INSERT INTO users (slug, name, email, role, password) VALUES (?, ?, ?, ?, ?)",
      [slug, name, email, role, pwd]
    );
    bumpSyncVersion("users");

    const newUser = {
      id: res.insertId,
      slug,
      name,
      email,
      role,
      password: pwd,
      avatarUrl: undefined,
    };

    return NextResponse.json({
      ok: true,
      message: `User ${name} berhasil ditambahkan.`,
      user: newUser,
    });
  } catch (err) {
    console.error("POST /api/users error:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const body = await req.json();
    const id = Number(body.id);

    if (!id) {
      return NextResponse.json({ ok: false, message: "ID tidak valid." }, { status: 400 });
    }

    if (body.action === "role") {
      await pool.query("UPDATE users SET role = ? WHERE id = ?", [
        String(body.role),
        id,
      ]);
      bumpSyncVersion("users");
      return NextResponse.json({ ok: true });
    }

    if (body.action === "resetPassword") {
      const trimmed = String(body.newPassword || "").trim();
      if (trimmed.length < 6) {
        return NextResponse.json(
          { ok: false, message: "Password minimal 6 karakter." },
          { status: 400 }
        );
      }
      await pool.query("UPDATE users SET password = ? WHERE id = ?", [trimmed, id]);
      return NextResponse.json({ ok: true, message: "Password berhasil direset." });
    }

    if (body.action === "changeOwnPassword") {
      const [rows] = await pool.query<mysql.RowDataPacket[]>(
        "SELECT password FROM users WHERE id = ?",
        [id]
      );
      if (rows.length === 0) {
        return NextResponse.json(
          { ok: false, message: "User tidak ditemukan." },
          { status: 404 }
        );
      }
      if (String(rows[0].password) !== String(body.oldPassword || "")) {
        return NextResponse.json(
          { ok: false, message: "Password sebelumnya salah." },
          { status: 400 }
        );
      }
      const trimmed = String(body.newPassword || "").trim();
      if (trimmed.length < 6) {
        return NextResponse.json(
          { ok: false, message: "Password baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      await pool.query("UPDATE users SET password = ? WHERE id = ?", [trimmed, id]);
      return NextResponse.json({ ok: true, message: "Password berhasil diganti." });
    }

    if (body.action === "avatar") {
      const avatarUrl = body.avatarUrl ? String(body.avatarUrl) : null;
      await pool.query("UPDATE users SET avatar_url = ? WHERE id = ?", [
        avatarUrl,
        id,
      ]);
      bumpSyncVersion("users");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, message: "Action tidak dikenal." }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/users error:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    await pool.query("DELETE FROM users WHERE id = ?", [id]);
    bumpSyncVersion("users");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/users error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
