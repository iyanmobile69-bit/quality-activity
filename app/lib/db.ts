import mysql, { type Pool } from "mysql2/promise";
import { ALL_MEMBERS } from "../data/team";

declare global {
  var __qaMysqlPool: Pool | undefined;
  var __qaDbReadyPromise: Promise<void> | undefined;
}

export function getPool(): Pool {
  if (!globalThis.__qaMysqlPool) {
    globalThis.__qaMysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST || "localhost",
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || "quality_activity",
      ...(process.env.MYSQL_SSL === "true"
        ? { ssl: { rejectUnauthorized: false } }
        : {}),
      waitForConnections: true,
      connectionLimit: 10,
    });
  }
  return globalThis.__qaMysqlPool;
}

async function initSchemaAndSeed() {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      slug VARCHAR(120) NOT NULL UNIQUE,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL UNIQUE,
      role VARCHAR(40) NOT NULL,
      password VARCHAR(120) NOT NULL,
      avatar_url LONGTEXT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      member_slug VARCHAR(120) NOT NULL,
      task_type ENUM('request', 'rutin') NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'Open',
      nama_tugas TEXT NOT NULL,
      sifat_pekerjaan VARCHAR(80) NOT NULL,
      requester VARCHAR(80) NOT NULL,
      requested_date VARCHAR(80) NOT NULL DEFAULT '',
      deadline_date VARCHAR(40) NOT NULL DEFAULT '',
      work_time_minutes INT NOT NULL DEFAULT 0,
      actual_achieved_date VARCHAR(40) NOT NULL DEFAULT '',
      INDEX idx_member_type (member_slug, task_type)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS deploy_logs (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      task_id BIGINT NULL,
      task_title TEXT NOT NULL,
      task_type ENUM('request', 'rutin') NOT NULL,
      from_name VARCHAR(120) NOT NULL,
      from_role VARCHAR(40) NOT NULL,
      to_name VARCHAR(120) NOT NULL,
      to_role VARCHAR(40) NOT NULL,
      deployed_by_name VARCHAR(120) NOT NULL,
      deployed_by_role VARCHAR(40) NOT NULL,
      deployed_at VARCHAR(80) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS feed_posts (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      author_slug VARCHAR(120) NOT NULL,
      author_name VARCHAR(120) NOT NULL,
      author_role VARCHAR(40) NOT NULL,
      title VARCHAR(255) NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      image_url LONGTEXT NULL,
      created_at VARCHAR(80) NOT NULL,
      likes_json TEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS feed_comments (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      post_id BIGINT NOT NULL,
      author_name VARCHAR(120) NOT NULL,
      author_role VARCHAR(40) NOT NULL,
      text TEXT NOT NULL,
      created_at VARCHAR(40) NOT NULL,
      INDEX idx_post_id (post_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS calendar_events (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      event_date VARCHAR(20) NOT NULL,
      title VARCHAR(255) NOT NULL,
      event_time VARCHAR(80) NOT NULL,
      location VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS quality_dinas (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      nama_bertugas VARCHAR(255) NOT NULL,
      member_non_qa VARCHAR(255) NOT NULL,
      tanggal_kunjungan VARCHAR(20) NOT NULL,
      tujuan_kunjungan TEXT NOT NULL,
      part_nomor VARCHAR(120) NOT NULL,
      nama_part VARCHAR(255) NOT NULL,
      model VARCHAR(120) NOT NULL,
      customer VARCHAR(255) NOT NULL,
      detail_problem TEXT NOT NULL,
      stok_part_customer INT NOT NULL DEFAULT 0,
      jumlah_ng_repair INT NOT NULL DEFAULT 0,
      jumlah_ng_sama_customer INT NOT NULL DEFAULT 0,
      analisis_singkat TEXT NOT NULL,
      remarks TEXT NOT NULL,
      foto_stdl_kwitansi LONGTEXT NULL,
      foto_sebelum_repair LONGTEXT NULL,
      foto_sesudah_repair LONGTEXT NULL,
      foto_lainnya LONGTEXT NULL,
      created_by VARCHAR(120) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      recipient_slug VARCHAR(120) NOT NULL,
      actor_slug VARCHAR(120) NOT NULL DEFAULT '',
      type VARCHAR(40) NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      href VARCHAR(255) NOT NULL,
      created_at VARCHAR(80) NOT NULL,
      INDEX idx_recipient (recipient_slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS notification_reads (
      user_slug VARCHAR(120) NOT NULL,
      notification_id BIGINT NOT NULL,
      PRIMARY KEY (user_slug, notification_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS notification_deletes (
      user_slug VARCHAR(120) NOT NULL,
      notification_id BIGINT NOT NULL,
      PRIMARY KEY (user_slug, notification_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  // Migrate existing @iyan-jr.com emails to @quality.com
  await pool.query(
    "UPDATE users SET email = REPLACE(email, '@iyan-jr.com', '@quality.com') WHERE email LIKE '%@iyan-jr.com'"
  );

  // Seed initial users & data only if users table is empty
  const [userCountRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM users"
  );
  const count = Number(userCountRows[0]?.cnt || 0);

  if (count === 0) {
    for (const member of ALL_MEMBERS) {
      await pool.query(
        "INSERT INTO users (slug, name, email, role, password) VALUES (?, ?, ?, ?, ?)",
        [member.slug, member.name, `${member.slug}@quality.com`, member.role, "123456"]
      );
      await pool.query(
        `INSERT INTO tasks (member_slug, task_type, status, nama_tugas, sifat_pekerjaan, requester, requested_date, deadline_date, work_time_minutes, actual_achieved_date)
         VALUES (?, 'request', 'Open', ?, 'Penting + Mendesak', 'Akrimni', '2026-12-16', '2026-12-18', 45, '')`,
        [member.slug, `Review & tindak lanjut request untuk ${member.name}`]
      );
      await pool.query(
        `INSERT INTO tasks (member_slug, task_type, status, nama_tugas, sifat_pekerjaan, requester, requested_date, deadline_date, work_time_minutes, actual_achieved_date)
         VALUES (?, 'rutin', 'Open', ?, 'Penting + Tidak Mendesak', 'Other', 'Setiap Hari • 08:00', '', 0, '')`,
        [member.slug, `Tugas rutin harian ${member.name} (${member.role})`]
      );
    }

    await pool.query(
      `INSERT INTO deploy_logs (task_title, task_type, from_name, from_role, to_name, to_role, deployed_by_name, deployed_by_role, deployed_at)
       VALUES ('Pengecekan stok barang gudang', 'request', 'Talahudin', 'Supervisor', 'Angga', 'Staf', 'Talahudin', 'Supervisor', '16 Des 2026 • 10:30')`
    );

    const [postRes] = await pool.query<mysql.ResultSetHeader>(
      `INSERT INTO feed_posts (author_slug, author_name, author_role, title, content, created_at, likes_json)
       VALUES ('akrimni', 'Akrimni', 'Manager', 'Update Target Mingguan Tim', 'Halo semuanya, jangan lupa cek Tugas Request dan Tugas Rutin masing-masing hari ini ya. Jika ada kendala, silakan diskusikan di kolom komentar.', '16 Des 2026 • 09:00', '["akrimni","dendi","angga"]')`
    );

    await pool.query(
      `INSERT INTO feed_comments (post_id, author_name, author_role, text, created_at)
       VALUES (?, 'Angga', 'Staf', 'Siap Pak, tugas request sudah saya cek dan sedang dikerjakan.', '09:15')`,
      [postRes.insertId]
    );

    await pool.query(
      `INSERT INTO feed_posts (author_slug, author_name, author_role, title, content, created_at, likes_json)
       VALUES ('talahudin', 'Talahudin', 'Supervisor', 'Koordinasi Jadwal Evaluasi', 'Jadwal evaluasi mingguan sudah tercatat di Kalender Kegiatan. Pastikan laporan pekerjaan sudah berstatus Closed sebelum pukul 17:00.', '16 Des 2026 • 13:30', '["talahudin","budi-s"]')`
    );

    await pool.query(
      `INSERT INTO calendar_events (event_date, title, event_time, location)
       VALUES ('2026-12-16', 'Evaluasi progres mingguan', '19:00', 'Ruang Meeting / Online')`
    );

    await pool.query(
      `INSERT INTO quality_dinas (nama_bertugas, member_non_qa, tanggal_kunjungan, tujuan_kunjungan, part_nomor, nama_part, model, customer, detail_problem, stok_part_customer, jumlah_ng_repair, jumlah_ng_sama_customer, analisis_singkat, remarks, created_by)
       VALUES ('Rendi, Angga, Salam', 'Budi S', '2026-12-16', 'Verifikasi & Repair Part NG di Line Customer', 'PN-8842-A', 'Bracket Mounting Front', 'K1A-2026', 'PT Astra Komponen', 'Terdapat goresan pada permukaan mounting bagian kanan.', 120, 8, 3, 'Terjadi gesekan saat proses packing sebelum pengiriman.', 'Sudah dilakukan repair dan penambahan pelindung busa.', 'Akrimni')`
    );
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!globalThis.__qaDbReadyPromise) {
    globalThis.__qaDbReadyPromise = initSchemaAndSeed().catch((err) => {
      globalThis.__qaDbReadyPromise = undefined;
      throw err;
    });
  }
  return globalThis.__qaDbReadyPromise;
}
