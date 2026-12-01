import crypto from "node:crypto";
import { getDb } from "./db";
import { getExchangeRate } from "./exchange-rate";
import type {
  BillingCycle,
  Category,
  Client,
  CurrencyCode,
  Expense,
  ExpenseStatus,
  MemberRole,
  PolicyCheck,
  Subscription,
  SubscriptionStatus,
  Workspace,
  WorkspaceMember,
  WorkspaceMode,
} from "./types";

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function currentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

interface WorkspaceRow {
  id: string;
  name: string;
  mode: WorkspaceMode;
  currency: CurrencyCode;
  storage_provider: string;
  storage_container: string;
  created_at: string;
}

function mapWorkspace(row: WorkspaceRow): Workspace {
  return {
    id: row.id,
    name: row.name,
    mode: row.mode,
    currency: row.currency,
    storageProvider: row.storage_provider,
    storageContainer: row.storage_container,
    createdAt: row.created_at,
  };
}

export class WorkspaceCurrencyConflictError extends Error {
  constructor() {
    super("Workspace currency changed while settings were being saved.");
    this.name = "WorkspaceCurrencyConflictError";
  }
}

export async function listWorkspaces(): Promise<Workspace[]> {
  const db = await getDb();
  const rows = await db.query<WorkspaceRow>(
    "SELECT id, name, mode, currency, storage_provider, storage_container, created_at FROM workspaces ORDER BY created_at ASC"
  );
  return rows.map(mapWorkspace);
}

export async function getWorkspace(id: string): Promise<Workspace | null> {
  const db = await getDb();
  const row = await db.get<WorkspaceRow>(
    "SELECT id, name, mode, currency, storage_provider, storage_container, created_at FROM workspaces WHERE id = ?",
    [id]
  );
  return row ? mapWorkspace(row) : null;
}

export async function createWorkspace(input: {
  name: string;
  mode: WorkspaceMode;
  currency?: CurrencyCode;
}): Promise<Workspace> {
  const db = await getDb();
  const id = newId("ws");
  const nowIso = new Date().toISOString();
  const currency = input.currency ?? "USD";
  const container = `${input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-receipts`;
  await db.execute(
    `INSERT INTO workspaces (id, name, mode, currency, storage_provider, storage_container, created_at)
     VALUES (?, ?, ?, ?, 'azure-blob', ?, ?)`,
    [id, input.name, input.mode, currency, container, nowIso]
  );

  // Seed default categories so new workspaces are immediately usable
  const defaults =
    input.mode === "Organization"
      ? [
          { name: "Cloud Infrastructure", limit: 5000 },
          { name: "SaaS & Tooling", limit: 2500 },
          { name: "Operations", limit: 1500 },
        ]
      : input.mode === "Professional"
        ? [
            { name: "Software & SaaS", limit: 400 },
            { name: "Hardware & Gear", limit: 600 },
            { name: "Client Travel", limit: 500 },
          ]
        : [
            { name: "Housing & Utilities", limit: 1500 },
            { name: "Groceries & Dining", limit: 500 },
            { name: "Subscriptions", limit: 150 },
          ];

  for (const cat of defaults) {
    await db.execute(
      `INSERT INTO categories (id, workspace_id, name, budget_limit, created_at) VALUES (?, ?, ?, ?, ?)`,
      [newId("cat"), id, cat.name, cat.limit, nowIso]
    );
  }

  return (await getWorkspace(id))!;
}

export async function updateWorkspace(
  id: string,
  patch: Partial<{
    name: string;
    currency: CurrencyCode;
    storageProvider: string;
    storageContainer: string;
  }>
): Promise<Workspace | null> {
  const db = await getDb();
  const existing = await getWorkspace(id);
  if (!existing) return null;

  const currency = patch.currency ?? existing.currency;
  const updateWorkspaceSql = `UPDATE workspaces
     SET name = ?, currency = ?, storage_provider = ?, storage_container = ?
     WHERE id = ?`;
  const updateWorkspaceParams = [
    patch.name ?? existing.name,
    currency,
    patch.storageProvider ?? existing.storageProvider,
    patch.storageContainer ?? existing.storageContainer,
    id,
  ];

  if (currency === existing.currency) {
    await db.execute(updateWorkspaceSql, updateWorkspaceParams);
    return getWorkspace(id);
  }

  const exchangeRate = await getExchangeRate(existing.currency, currency);
  const converted = await db.transaction(async (transaction) => {
    const current = await transaction.get<{ currency: CurrencyCode }>(
      "SELECT currency FROM workspaces WHERE id = ?",
      [id]
    );
    if (!current) return false;
    if (current.currency !== existing.currency) {
      throw new WorkspaceCurrencyConflictError();
    }

    await transaction.execute(
      `UPDATE expenses
       SET amount = ROUND(amount * ? * 100) / 100
       WHERE workspace_id = ?`,
      [exchangeRate, id]
    );
    await transaction.execute(
      `UPDATE subscriptions
       SET amount = ROUND(amount * ? * 100) / 100
       WHERE workspace_id = ?`,
      [exchangeRate, id]
    );
    await transaction.execute(
      `UPDATE categories
       SET budget_limit = ROUND(budget_limit * ? * 100) / 100
       WHERE workspace_id = ?`,
      [exchangeRate, id]
    );
    await transaction.execute(
      `UPDATE clients
       SET hourly_rate = ROUND(hourly_rate * ? * 100) / 100
       WHERE workspace_id = ?`,
      [exchangeRate, id]
    );
    await transaction.execute(updateWorkspaceSql, updateWorkspaceParams);
    return true;
  });

  if (!converted) return null;
  return getWorkspace(id);
}

interface CategoryRow {
  id: string;
  workspace_id: string;
  name: string;
  budget_limit: number;
  created_at: string;
}

export async function listCategories(workspaceId: string): Promise<Category[]> {
  const db = await getDb();
  const rows = await db.query<CategoryRow>(
    "SELECT id, workspace_id, name, budget_limit, created_at FROM categories WHERE workspace_id = ? ORDER BY name ASC",
    [workspaceId]
  );
  return rows.map((r) => ({
    id: r.id,
    workspaceId: r.workspace_id,
    name: r.name,
    budgetLimit: Number(r.budget_limit),
    createdAt: r.created_at,
  }));
}

export async function createCategory(input: {
  workspaceId: string;
  name: string;
  budgetLimit: number;
}): Promise<Category> {
  const db = await getDb();
  const id = newId("cat");
  const nowIso = new Date().toISOString();
  await db.execute(
    `INSERT INTO categories (id, workspace_id, name, budget_limit, created_at) VALUES (?, ?, ?, ?, ?)`,
    [id, input.workspaceId, input.name, input.budgetLimit, nowIso]
  );
  return {
    id,
    workspaceId: input.workspaceId,
    name: input.name,
    budgetLimit: input.budgetLimit,
    createdAt: nowIso,
  };
}

export async function updateCategoryLimit(
  id: string,
  budgetLimit: number
): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE categories SET budget_limit = ? WHERE id = ?", [
    budgetLimit,
    id,
  ]);
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM categories WHERE id = ?", [id]);
}

interface ExpenseJoinedRow {
  id: string;
  workspace_id: string;
  category_id: string;
  category_name: string | null;
  member_id: string | null;
  member_name: string | null;
  member_department: string | null;
  client_id: string | null;
  client_name: string | null;
  project_name: string | null;
  merchant: string;
  description: string;
  amount: number;
  date: string;
  status: ExpenseStatus;
  tax_deductible: number;
  billable: number;
  receipt_url: string;
  notes: string;
  policy_check: PolicyCheck;
  created_at: string;
}

function mapExpense(row: ExpenseJoinedRow): Expense {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    categoryId: row.category_id,
    categoryName: row.category_name ?? "Uncategorized",
    memberId: row.member_id,
    memberName: row.member_name,
    memberDepartment: row.member_department,
    clientId: row.client_id,
    clientName: row.client_name,
    projectName: row.project_name,
    merchant: row.merchant,
    description: row.description,
    amount: Number(row.amount),
    date: row.date,
    status: row.status,
    taxDeductible: Boolean(row.tax_deductible),
    billable: Boolean(row.billable),
    receiptUrl: row.receipt_url,
    notes: row.notes,
    policyCheck: row.policy_check,
    createdAt: row.created_at,
  };
}

export async function listExpenses(
  workspaceId: string,
  filters?: {
    search?: string;
    categoryId?: string;
    status?: string;
    taxDeductible?: boolean;
    from?: string;
    to?: string;
  }
): Promise<Expense[]> {
  const db = await getDb();
  const clauses = ["e.workspace_id = ?"];
  const params: unknown[] = [workspaceId];

  if (filters?.categoryId && filters.categoryId !== "ALL") {
    clauses.push("e.category_id = ?");
    params.push(filters.categoryId);
  }
  if (filters?.status && filters.status !== "ALL") {
    clauses.push("e.status = ?");
    params.push(filters.status);
  }
  if (filters?.taxDeductible) {
    clauses.push("e.tax_deductible = 1");
  }
  if (filters?.from) {
    clauses.push("e.date >= ?");
    params.push(filters.from);
  }
  if (filters?.to) {
    clauses.push("e.date <= ?");
    params.push(filters.to);
  }

  const sql = `
    SELECT e.*,
           c.name AS category_name,
           m.name AS member_name,
           m.department AS member_department,
           cl.name AS client_name,
           cl.project_name AS project_name
    FROM expenses e
    LEFT JOIN categories c ON e.category_id = c.id
    LEFT JOIN workspace_members m ON e.member_id = m.id
    LEFT JOIN clients cl ON e.client_id = cl.id
    WHERE ${clauses.join(" AND ")}
    ORDER BY e.date DESC, e.created_at DESC
  `;

  const rows = await db.query<ExpenseJoinedRow>(sql, params);
  let items = rows.map(mapExpense);

  if (filters?.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (x) =>
        x.merchant.toLowerCase().includes(q) ||
        x.description.toLowerCase().includes(q) ||
        (x.categoryName ?? "").toLowerCase().includes(q) ||
        (x.memberName ?? "").toLowerCase().includes(q) ||
        (x.clientName ?? "").toLowerCase().includes(q)
    );
  }

  return items;
}

export async function getExpense(id: string): Promise<Expense | null> {
  const db = await getDb();
  const row = await db.get<ExpenseJoinedRow>(
    `SELECT e.*,
            c.name AS category_name,
            m.name AS member_name,
            m.department AS member_department,
            cl.name AS client_name,
            cl.project_name AS project_name
     FROM expenses e
     LEFT JOIN categories c ON e.category_id = c.id
     LEFT JOIN workspace_members m ON e.member_id = m.id
     LEFT JOIN clients cl ON e.client_id = cl.id
     WHERE e.id = ?`,
    [id]
  );
  return row ? mapExpense(row) : null;
}

export async function createExpense(input: {
  workspaceId: string;
  categoryId: string;
  memberId?: string | null;
  clientId?: string | null;
  merchant: string;
  description?: string;
  amount: number;
  date: string;
  status?: ExpenseStatus;
  taxDeductible?: boolean;
  billable?: boolean;
  receiptUrl?: string;
  notes?: string;
}): Promise<Expense> {
  const db = await getDb();
  const id = newId("exp");
  const nowIso = new Date().toISOString();
  const policyCheck: PolicyCheck =
    input.amount > 1000 && !input.receiptUrl ? "Flagged" : "Passed";

  await db.execute(
    `INSERT INTO expenses (id, workspace_id, category_id, member_id, client_id, merchant, description, amount, date, status, tax_deductible, billable, receipt_url, notes, policy_check, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.workspaceId,
      input.categoryId,
      input.memberId ?? null,
      input.clientId ?? null,
      input.merchant,
      input.description ?? "",
      input.amount,
      input.date,
      input.status ?? "Approved",
      input.taxDeductible ? 1 : 0,
      input.billable ? 1 : 0,
      input.receiptUrl ?? `azure://monoledger-receipts/${id}.pdf`,
      input.notes ?? "",
      policyCheck,
      nowIso,
    ]
  );
  return (await getExpense(id))!;
}

export async function updateExpense(
  id: string,
  patch: Partial<{
    categoryId: string;
    clientId: string | null;
    merchant: string;
    description: string;
    amount: number;
    date: string;
    status: ExpenseStatus;
    taxDeductible: boolean;
    billable: boolean;
    notes: string;
    policyCheck: PolicyCheck;
  }>
): Promise<Expense | null> {
  const db = await getDb();
  const existing = await getExpense(id);
  if (!existing) return null;

  await db.execute(
    `UPDATE expenses
     SET category_id = ?, client_id = ?, merchant = ?, description = ?, amount = ?,
         date = ?, status = ?, tax_deductible = ?, billable = ?, notes = ?, policy_check = ?
     WHERE id = ?`,
    [
      patch.categoryId ?? existing.categoryId,
      patch.clientId !== undefined ? patch.clientId : existing.clientId,
      patch.merchant ?? existing.merchant,
      patch.description ?? existing.description,
      patch.amount ?? existing.amount,
      patch.date ?? existing.date,
      patch.status ?? existing.status,
      patch.taxDeductible !== undefined
        ? patch.taxDeductible
          ? 1
          : 0
        : existing.taxDeductible
          ? 1
          : 0,
      patch.billable !== undefined
        ? patch.billable
          ? 1
          : 0
        : existing.billable
          ? 1
          : 0,
      patch.notes ?? existing.notes,
      patch.policyCheck ?? existing.policyCheck,
      id,
    ]
  );

  return getExpense(id);
}

export async function deleteExpense(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM expenses WHERE id = ?", [id]);
}

interface SubscriptionJoinedRow {
  id: string;
  workspace_id: string;
  category_id: string;
  category_name: string | null;
  name: string;
  vendor: string;
  amount: number;
  billing_cycle: BillingCycle;
  next_billing_date: string;
  status: SubscriptionStatus;
  auto_renew: number;
  created_at: string;
}

function mapSubscription(row: SubscriptionJoinedRow): Subscription {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    categoryId: row.category_id,
    categoryName: row.category_name ?? "Software",
    name: row.name,
    vendor: row.vendor,
    amount: Number(row.amount),
    billingCycle: row.billing_cycle,
    nextBillingDate: row.next_billing_date,
    status: row.status,
    autoRenew: Boolean(row.auto_renew),
    createdAt: row.created_at,
  };
}

export async function listSubscriptions(
  workspaceId: string
): Promise<Subscription[]> {
  const db = await getDb();
  const rows = await db.query<SubscriptionJoinedRow>(
    `SELECT s.*, c.name AS category_name
     FROM subscriptions s
     LEFT JOIN categories c ON s.category_id = c.id
     WHERE s.workspace_id = ?
     ORDER BY s.next_billing_date ASC`,
    [workspaceId]
  );
  return rows.map(mapSubscription);
}

export async function createSubscription(input: {
  workspaceId: string;
  categoryId: string;
  name: string;
  vendor: string;
  amount: number;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  status?: SubscriptionStatus;
  autoRenew?: boolean;
}): Promise<Subscription> {
  const db = await getDb();
  const id = newId("sub");
  const nowIso = new Date().toISOString();
  await db.execute(
    `INSERT INTO subscriptions (id, workspace_id, category_id, name, vendor, amount, billing_cycle, next_billing_date, status, auto_renew, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.workspaceId,
      input.categoryId,
      input.name,
      input.vendor,
      input.amount,
      input.billingCycle,
      input.nextBillingDate,
      input.status ?? "Active",
      input.autoRenew !== false ? 1 : 0,
      nowIso,
    ]
  );
  const row = await db.get<SubscriptionJoinedRow>(
    `SELECT s.*, c.name AS category_name
     FROM subscriptions s
     LEFT JOIN categories c ON s.category_id = c.id
     WHERE s.id = ?`,
    [id]
  );
  return mapSubscription(row!);
}

export async function updateSubscription(
  id: string,
  patch: Partial<{
    status: SubscriptionStatus;
    autoRenew: boolean;
    amount: number;
    billingCycle: BillingCycle;
    nextBillingDate: string;
  }>
): Promise<Subscription | null> {
  const db = await getDb();
  const existing = await db.get<SubscriptionJoinedRow>(
    `SELECT s.*, c.name AS category_name FROM subscriptions s LEFT JOIN categories c ON s.category_id = c.id WHERE s.id = ?`,
    [id]
  );
  if (!existing) return null;

  await db.execute(
    `UPDATE subscriptions
     SET status = ?, auto_renew = ?, amount = ?, billing_cycle = ?, next_billing_date = ?
     WHERE id = ?`,
    [
      patch.status ?? existing.status,
      patch.autoRenew !== undefined ? (patch.autoRenew ? 1 : 0) : existing.auto_renew,
      patch.amount ?? existing.amount,
      patch.billingCycle ?? existing.billing_cycle,
      patch.nextBillingDate ?? existing.next_billing_date,
      id,
    ]
  );

  const updated = await db.get<SubscriptionJoinedRow>(
    `SELECT s.*, c.name AS category_name FROM subscriptions s LEFT JOIN categories c ON s.category_id = c.id WHERE s.id = ?`,
    [id]
  );
  return updated ? mapSubscription(updated) : null;
}

export async function deleteSubscription(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM subscriptions WHERE id = ?", [id]);
}

export interface BudgetSummary extends Category {
  spent: number;
  remaining: number;
  percentUsed: number;
  overBudget: boolean;
  transactionCount: number;
}

export async function listBudgets(workspaceId: string): Promise<BudgetSummary[]> {
  const db = await getDb();
  const categories = await listCategories(workspaceId);
  const ym = currentYearMonth();
  const rows = await db.query<{
    category_id: string;
    total: number;
    tx_count: number;
  }>(
    `SELECT category_id, SUM(amount) AS total, COUNT(*) AS tx_count
     FROM expenses
     WHERE workspace_id = ?
       AND status != 'Rejected'
       AND substr(date, 1, 7) = ?
     GROUP BY category_id`,
    [workspaceId, ym]
  );

  const byCat = new Map<string, { total: number; count: number }>();
  for (const r of rows) {
    byCat.set(r.category_id, {
      total: Number(r.total ?? 0),
      count: Number(r.tx_count ?? 0),
    });
  }

  return categories.map((cat) => {
    const stat = byCat.get(cat.id) ?? { total: 0, count: 0 };
    const spent = stat.total;
    const remaining = cat.budgetLimit - spent;
    const percentUsed =
      cat.budgetLimit > 0 ? Math.round((spent / cat.budgetLimit) * 100) : 0;
    return {
      ...cat,
      spent,
      remaining,
      percentUsed,
      overBudget: cat.budgetLimit > 0 && spent > cat.budgetLimit,
      transactionCount: stat.count,
    };
  });
}

interface MemberRow {
  id: string;
  workspace_id: string;
  user_id: string | null;
  name: string;
  email: string;
  role: MemberRole;
  department: string;
  status: "Active" | "Pending";
  created_at: string;
}

export async function listMembers(workspaceId: string): Promise<WorkspaceMember[]> {
  const db = await getDb();
  const rows = await db.query<MemberRow>(
    "SELECT * FROM workspace_members WHERE workspace_id = ? ORDER BY created_at ASC",
    [workspaceId]
  );
  return rows.map((r) => ({
    id: r.id,
    workspaceId: r.workspace_id,
    userId: r.user_id,
    name: r.name,
    email: r.email,
    role: r.role,
    department: r.department,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function createMember(input: {
  workspaceId: string;
  name: string;
  email: string;
  role: MemberRole;
  department: string;
}): Promise<WorkspaceMember> {
  const db = await getDb();
  const id = newId("mem");
  const nowIso = new Date().toISOString();
  await db.execute(
    `INSERT INTO workspace_members (id, workspace_id, user_id, name, email, role, department, status, created_at)
     VALUES (?, ?, NULL, ?, ?, ?, ?, 'Pending', ?)`,
    [id, input.workspaceId, input.name, input.email, input.role, input.department, nowIso]
  );
  return {
    id,
    workspaceId: input.workspaceId,
    userId: null,
    name: input.name,
    email: input.email,
    role: input.role,
    department: input.department,
    status: "Pending",
    createdAt: nowIso,
  };
}

export async function updateMemberRole(id: string, role: MemberRole): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE workspace_members SET role = ? WHERE id = ?", [role, id]);
}

interface ClientRow {
  id: string;
  workspace_id: string;
  name: string;
  project_name: string;
  hourly_rate: number;
  status: string;
  created_at: string;
}

export async function listClients(workspaceId: string): Promise<Client[]> {
  const db = await getDb();
  const rows = await db.query<ClientRow>(
    "SELECT * FROM clients WHERE workspace_id = ? ORDER BY name ASC",
    [workspaceId]
  );
  return rows.map((r) => ({
    id: r.id,
    workspaceId: r.workspace_id,
    name: r.name,
    projectName: r.project_name,
    hourlyRate: Number(r.hourly_rate),
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function createClient(input: {
  workspaceId: string;
  name: string;
  projectName: string;
  hourlyRate: number;
}): Promise<Client> {
  const db = await getDb();
  const id = newId("cli");
  const nowIso = new Date().toISOString();
  await db.execute(
    `INSERT INTO clients (id, workspace_id, name, project_name, hourly_rate, status, created_at)
     VALUES (?, ?, ?, ?, ?, 'Active', ?)`,
    [id, input.workspaceId, input.name, input.projectName, input.hourlyRate, nowIso]
  );
  return {
    id,
    workspaceId: input.workspaceId,
    name: input.name,
    projectName: input.projectName,
    hourlyRate: input.hourlyRate,
    status: "Active",
    createdAt: nowIso,
  };
}
