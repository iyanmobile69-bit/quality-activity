import { ensureDatabaseReady, getPool } from "./db";
import { bumpSyncVersion } from "./syncVersion";

export type NotificationType = "task" | "deploy" | "calendar";

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

let notificationsTablesReady = false;

export async function ensureNotificationsTables(): Promise<void> {
  await ensureDatabaseReady();
  if (notificationsTablesReady) return;
  const pool = getPool();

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

  notificationsTablesReady = true;
}

function formatNotifTime(now: Date): string {
  const day = now.getDate();
  const month = MONTHS_ID[now.getMonth()] ?? "";
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${day} ${month} • ${hh}:${mm}`;
}

export async function createNotification(input: {
  recipientSlug: string;
  actorSlug?: string;
  type: NotificationType;
  title: string;
  message: string;
  href: string;
}): Promise<void> {
  await ensureNotificationsTables();
  const pool = getPool();
  const createdAt = formatNotifTime(new Date());

  await pool.query(
    `INSERT INTO notifications (recipient_slug, actor_slug, type, title, message, href, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.recipientSlug,
      input.actorSlug ?? "",
      input.type,
      input.title,
      input.message,
      input.href,
      createdAt,
    ]
  );
  bumpSyncVersion("notifications");
}
