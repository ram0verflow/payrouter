import Database from "better-sqlite3";
import type { SpendStore } from "@payrouter/core";

let db: Database.Database;

export function initDb(dbPath: string): Database.Database {
  db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

export function getDb(): Database.Database {
  if (!db) throw new Error("Database not initialized — call initDb first");
  return db;
}

function migrate(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      merchant TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      rail TEXT NOT NULL,
      category TEXT,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      tx_reference TEXT,
      receipt_data TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS mandates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      agent_pattern TEXT DEFAULT '*',
      daily_limit REAL,
      per_tx_limit REAL,
      monthly_limit REAL,
      allowed_categories TEXT,
      blocked_categories TEXT,
      allowed_merchants TEXT,
      blocked_merchants TEXT,
      allowed_rails TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS spend_tracking (
      agent_id TEXT NOT NULL,
      date TEXT NOT NULL,
      rail TEXT NOT NULL,
      category TEXT DEFAULT 'uncategorized',
      total_spent REAL NOT NULL DEFAULT 0,
      tx_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (agent_id, date, rail, category)
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT,
      type TEXT,
      first_seen TEXT NOT NULL DEFAULT (datetime('now')),
      last_seen TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      total_spent REAL DEFAULT 0,
      tx_count INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS rail_status (
      rail TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 1,
      last_check TEXT,
      balance REAL,
      balance_currency TEXT,
      health TEXT DEFAULT 'unknown'
    );
  `);
}

export function createSqliteSpendStore(): SpendStore {
  const _db = () => getDb();

  return {
    getDailySpend(agentId: string, date: string): number {
      const row = _db()
        .prepare(
          `SELECT COALESCE(SUM(total_spent), 0) as total
           FROM spend_tracking
           WHERE agent_id = ? AND date = ?`,
        )
        .get(agentId, date) as { total: number } | undefined;
      return row?.total ?? 0;
    },

    getMonthlySpend(agentId: string, yearMonth: string): number {
      const row = _db()
        .prepare(
          `SELECT COALESCE(SUM(total_spent), 0) as total
           FROM spend_tracking
           WHERE agent_id = ? AND date LIKE ?`,
        )
        .get(agentId, `${yearMonth}%`) as { total: number } | undefined;
      return row?.total ?? 0;
    },

    getCategorySpend(agentId: string, category: string, date: string): number {
      const row = _db()
        .prepare(
          `SELECT COALESCE(SUM(total_spent), 0) as total
           FROM spend_tracking
           WHERE agent_id = ? AND category = ? AND date = ?`,
        )
        .get(agentId, category, date) as { total: number } | undefined;
      return row?.total ?? 0;
    },

    recordSpend(
      agentId: string,
      amount: number,
      rail: string,
      category: string,
    ): void {
      const date = new Date().toISOString().slice(0, 10);
      _db()
        .prepare(
          `INSERT INTO spend_tracking (agent_id, date, rail, category, total_spent, tx_count)
           VALUES (?, ?, ?, ?, ?, 1)
           ON CONFLICT(agent_id, date, rail, category) DO UPDATE
           SET total_spent = total_spent + ?, tx_count = tx_count + 1`,
        )
        .run(agentId, date, rail, category, amount, amount);
    },
  };
}

export function insertTransaction(tx: {
  id: string;
  agent_id: string;
  merchant: string;
  amount: number;
  currency: string;
  rail: string;
  category?: string;
  description?: string;
  status: string;
  tx_reference?: string;
  receipt_data?: string;
}): void {
  getDb()
    .prepare(
      `INSERT INTO transactions (id, agent_id, merchant, amount, currency, rail, category, description, status, tx_reference, receipt_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      tx.id,
      tx.agent_id,
      tx.merchant,
      tx.amount,
      tx.currency,
      tx.rail,
      tx.category ?? null,
      tx.description ?? null,
      tx.status,
      tx.tx_reference ?? null,
      tx.receipt_data ?? null,
    );
}

export function listTransactions(opts: {
  limit?: number;
  rail?: string;
  since?: string;
  agent_id?: string;
}): Array<Record<string, unknown>> {
  let sql = "SELECT * FROM transactions WHERE 1=1";
  const params: unknown[] = [];

  if (opts.rail && opts.rail !== "all") {
    sql += " AND rail = ?";
    params.push(opts.rail);
  }
  if (opts.since) {
    sql += " AND created_at >= ?";
    params.push(opts.since);
  }
  if (opts.agent_id) {
    sql += " AND agent_id = ?";
    params.push(opts.agent_id);
  }

  sql += " ORDER BY created_at DESC LIMIT ?";
  params.push(opts.limit ?? 10);

  return getDb().prepare(sql).all(...params) as Array<Record<string, unknown>>;
}

export function upsertAgent(agentId: string): void {
  getDb()
    .prepare(
      `INSERT INTO agents (id, last_seen)
       VALUES (?, datetime('now'))
       ON CONFLICT(id) DO UPDATE SET last_seen = datetime('now')`,
    )
    .run(agentId);
}
