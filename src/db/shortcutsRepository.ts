import { DEFAULT_IOS_SHORTCUTS } from "@/features/shortcuts/defaultIosShortcuts";
import { ShortcutSchema, type AppShortcut } from "@/lib/schemas";
import { getDatabase } from "./database";

const SEEDED_PREF_KEY = "ios_shortcuts_seeded";

interface ShortcutRow {
  id: string;
  label: string;
  url_scheme: string;
  is_custom: number;
  created_at: number;
}

function mapRow(row: ShortcutRow): AppShortcut {
  return {
    id: row.id,
    label: row.label,
    urlScheme: row.url_scheme,
    isCustom: row.is_custom === 1,
    createdAt: row.created_at,
  };
}

async function ensureSeeded(): Promise<void> {
  const db = await getDatabase();
  const flag = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM preferences WHERE key = ?",
    SEEDED_PREF_KEY,
  );
  if (flag) return;

  const now = Date.now();
  await db.withTransactionAsync(async () => {
    for (const item of DEFAULT_IOS_SHORTCUTS) {
      await db.runAsync(
        `INSERT OR IGNORE INTO shortcuts (id, label, url_scheme, is_custom, created_at)
         VALUES (?, ?, ?, 0, ?)`,
        item.id,
        item.label,
        item.urlScheme,
        now,
      );
    }
    await db.runAsync(
      "INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)",
      SEEDED_PREF_KEY,
      "1",
    );
  });
}

export async function listShortcuts(): Promise<AppShortcut[]> {
  await ensureSeeded();
  const db = await getDatabase();
  const rows = await db.getAllAsync<ShortcutRow>(
    "SELECT id, label, url_scheme, is_custom, created_at FROM shortcuts ORDER BY LOWER(label) ASC",
  );
  return rows.map(mapRow);
}

export async function addCustomShortcut(
  label: string,
  urlScheme: string,
): Promise<AppShortcut> {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const id = `custom.${slug || "shortcut"}.${Date.now()}`;

  const parsed = ShortcutSchema.parse({
    id,
    label,
    urlScheme,
    isCustom: true,
    createdAt: Date.now(),
  });

  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO shortcuts (id, label, url_scheme, is_custom, created_at)
     VALUES (?, ?, ?, 1, ?)`,
    parsed.id,
    parsed.label,
    parsed.urlScheme,
    parsed.createdAt,
  );
  return parsed;
}

export async function deleteCustomShortcut(id: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM shortcuts WHERE id = ? AND is_custom = 1", id);
    await db.runAsync("DELETE FROM favorites WHERE package_name = ?", id);
  });
}
