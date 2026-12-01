import fs from "node:fs";
import path from "node:path";
import type { Pool as PgPool, PoolClient } from "pg";

export interface DbOperations {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  execute(sql: string, params?: unknown[]): Promise<void>;
}

export interface DbClient extends DbOperations {
  dialect: "postgres" | "sqlite";
  transaction<T>(
    operation: (transaction: DbOperations) => Promise<T>
  ): Promise<T>;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('Personal', 'Professional', 'Organization')),
    currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'EUR', 'NPR', 'GBP')),
    storage_provider TEXT NOT NULL DEFAULT 'azure-blob',
    storage_container TEXT NOT NULL DEFAULT 'monoledger-receipts',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS workspace_members (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('Admin', 'Manager', 'Member')),
    department TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Pending')),
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    budget_limit DOUBLE PRECISION NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS clients (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    project_name TEXT NOT NULL,
    hourly_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Active',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    member_id TEXT REFERENCES workspace_members(id) ON DELETE SET NULL,
    client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
    merchant TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    amount DOUBLE PRECISION NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Approved', 'Pending', 'Rejected')),
    tax_deductible INTEGER NOT NULL DEFAULT 0,
    billable INTEGER NOT NULL DEFAULT 0,
    receipt_url TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    policy_check TEXT NOT NULL DEFAULT 'Passed',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    vendor TEXT NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('Monthly', 'Annual', 'Quarterly')),
    next_billing_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Active', 'Paused')),
    auto_renew INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_expenses_workspace_date ON expenses(workspace_id, date DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_subscriptions_workspace ON subscriptions(workspace_id, next_billing_date)`,
  `CREATE INDEX IF NOT EXISTS idx_categories_workspace ON categories(workspace_id)`,
  `CREATE INDEX IF NOT EXISTS idx_members_workspace ON workspace_members(workspace_id)`,
];

function toPgPlaceholders(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

interface SqliteDatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): unknown[];
    get(...params: unknown[]): unknown;
    run(...params: unknown[]): unknown;
  };
}

function createPostgresOperations(executor: PgPool | PoolClient): DbOperations {
  return {
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const res = await executor.query(toPgPlaceholders(sql), params);
      return res.rows as T[];
    },
    async get<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const res = await executor.query(toPgPlaceholders(sql), params);
      return (res.rows[0] as T | undefined) ?? null;
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      await executor.query(toPgPlaceholders(sql), params);
    },
  };
}

function createSqliteOperations(db: SqliteDatabaseLike): DbOperations {
  return {
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = db.prepare(sql);
      return stmt.all(...(params as never[])) as T[];
    },
    async get<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = db.prepare(sql);
      return (stmt.get(...(params as never[])) as T | undefined) ?? null;
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      const stmt = db.prepare(sql);
      stmt.run(...(params as never[]));
    },
  };
}

declare global {
  var __monoledgerDbClient: DbClient | undefined;
  var __monoledgerDbInitPromise: Promise<DbClient> | undefined;
}

async function createClient(): Promise<DbClient> {
  const dbUrl = process.env.DATABASE_URL ?? "";
  const isPostgres =
    dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

  if (isPostgres) {
    const { Pool } = await import("pg");
    const pool: PgPool = new Pool({
      connectionString: dbUrl,
      ssl:
        dbUrl.includes("sslmode=require") || dbUrl.includes("azure.com")
          ? { rejectUnauthorized: false }
          : undefined,
    });

    for (const stmt of SCHEMA_STATEMENTS) {
      await pool.query(stmt);
    }

    const operations = createPostgresOperations(pool);
    return {
      dialect: "postgres",
      ...operations,
      async transaction<T>(
        operation: (transaction: DbOperations) => Promise<T>
      ): Promise<T> {
        const connection = await pool.connect();
        try {
          await connection.query("BEGIN");
          const result = await operation(createPostgresOperations(connection));
          await connection.query("COMMIT");
          return result;
        } catch (error) {
          try {
            await connection.query("ROLLBACK");
          } catch (rollbackError) {
            console.error(
              "Failed to roll back PostgreSQL transaction:",
              rollbackError
            );
          }
          throw error;
        } finally {
          connection.release();
        }
      },
    };
  }

  // Local SQLite via built-in Node 24 node:sqlite (zero native compilation)
  const filePath = dbUrl.startsWith("file:")
    ? path.resolve(process.cwd(), dbUrl.slice(5))
    : path.resolve(process.cwd(), "data", "monoledger.db");

  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const sqliteMod = (
    process as unknown as {
      getBuiltinModule?: (id: string) => { DatabaseSync: new (p: string) => SqliteDatabaseLike };
    }
  ).getBuiltinModule?.("node:sqlite");

  if (!sqliteMod) {
    throw new Error(
      "Built-in node:sqlite module is unavailable. Use Node 22+ or configure DATABASE_URL with PostgreSQL."
    );
  }

  const db = new sqliteMod.DatabaseSync(filePath);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");

  for (const stmt of SCHEMA_STATEMENTS) {
    db.exec(stmt);
  }

  const operations = createSqliteOperations(db);
  return {
    dialect: "sqlite",
    ...operations,
    async transaction<T>(
      operation: (transaction: DbOperations) => Promise<T>
    ): Promise<T> {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = await operation(operations);
        db.exec("COMMIT");
        return result;
      } catch (error) {
        try {
          db.exec("ROLLBACK");
        } catch (rollbackError) {
          console.error(
            "Failed to roll back SQLite transaction:",
            rollbackError
          );
        }
        throw error;
      }
    },
  };
}

export async function getDb(): Promise<DbClient> {
  if (globalThis.__monoledgerDbClient) {
    return globalThis.__monoledgerDbClient;
  }

  if (!globalThis.__monoledgerDbInitPromise) {
    globalThis.__monoledgerDbInitPromise = (async () => {
      const client = await createClient();
      const { ensureSeeded } = await import("./seed");
      await ensureSeeded(client);
      globalThis.__monoledgerDbClient = client;
      return client;
    })();
  }

  return globalThis.__monoledgerDbInitPromise;
}
