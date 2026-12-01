import crypto from "node:crypto";
import type { DbClient } from "./db";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function formatYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, days: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return formatYMD(d);
}

function monthDay(base: Date, monthsAgo: number, day: number): string {
  const target = new Date(base.getFullYear(), base.getMonth() - monthsAgo, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const clamped = Math.min(day, maxDay);
  return formatYMD(new Date(target.getFullYear(), target.getMonth(), clamped));
}

export async function ensureSeeded(db: DbClient): Promise<void> {
  const existing = await db.get<{ count: number | string }>(
    "SELECT COUNT(*) as count FROM workspaces"
  );
  if (existing && Number(existing.count) > 0) {
    return;
  }

  const now = new Date();
  const nowIso = now.toISOString();

  // Demo User
  const demoUserId = "usr-elena";
  await db.execute(
    `INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)`,
    [demoUserId, "elena@monoledger.io", "Elena Vance", hashPassword("monoledger123"), nowIso]
  );

  // 3 Pre-populated Workspaces
  const workspaces = [
    {
      id: "ws-personal",
      name: "Personal Wallet",
      mode: "Personal",
      currency: "USD",
      storageProvider: "azure-blob",
      storageContainer: "personal-receipts",
    },
    {
      id: "ws-pro",
      name: "Freelance Studio",
      mode: "Professional",
      currency: "USD",
      storageProvider: "azure-blob",
      storageContainer: "studio-receipts",
    },
    {
      id: "ws-org",
      name: "Acme Corp",
      mode: "Organization",
      currency: "USD",
      storageProvider: "azure-blob",
      storageContainer: "acme-corp-vault",
    },
  ];

  for (const ws of workspaces) {
    await db.execute(
      `INSERT INTO workspaces (id, name, mode, currency, storage_provider, storage_container, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [ws.id, ws.name, ws.mode, ws.currency, ws.storageProvider, ws.storageContainer, nowIso]
    );
  }

  // Categories across all 3 workspaces
  const categories = [
    // Personal
    { id: "cat-p-housing", ws: "ws-personal", name: "Housing & Utilities", limit: 1850 },
    { id: "cat-p-dining", ws: "ws-personal", name: "Groceries & Dining", limit: 550 },
    { id: "cat-p-software", ws: "ws-personal", name: "Cloud & Software", limit: 140 },
    { id: "cat-p-travel", ws: "ws-personal", name: "Transport & Transit", limit: 280 },
    { id: "cat-p-health", ws: "ws-personal", name: "Health & Fitness", limit: 200 },

    // Professional
    { id: "cat-f-saas", ws: "ws-pro", name: "Software & SaaS", limit: 450 },
    { id: "cat-f-hardware", ws: "ws-pro", name: "Hardware & Gear", limit: 800 },
    { id: "cat-f-travel", ws: "ws-pro", name: "Client Travel", limit: 600 },
    { id: "cat-f-subcontractors", ws: "ws-pro", name: "Subcontractors", limit: 2200 },
    { id: "cat-f-workspace", ws: "ws-pro", name: "Workspace & Studio", limit: 500 },

    // Organization
    { id: "cat-o-cloud", ws: "ws-org", name: "Cloud Infrastructure", limit: 7500 },
    { id: "cat-o-saas", ws: "ws-org", name: "SaaS & Tooling", limit: 3500 },
    { id: "cat-o-travel", ws: "ws-org", name: "Team Travel & Offsites", limit: 2400 },
    { id: "cat-o-marketing", ws: "ws-org", name: "Marketing & Growth", limit: 4200 },
    { id: "cat-o-ops", ws: "ws-org", name: "Office Operations", limit: 1600 },
  ];

  for (const c of categories) {
    await db.execute(
      `INSERT INTO categories (id, workspace_id, name, budget_limit, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [c.id, c.ws, c.name, c.limit, nowIso]
    );
  }

  // Workspace Members
  const members = [
    { id: "mem-p-1", ws: "ws-personal", uid: demoUserId, name: "Elena Vance", email: "elena@monoledger.io", role: "Admin", dept: "Personal", status: "Active" },
    { id: "mem-f-1", ws: "ws-pro", uid: demoUserId, name: "Elena Vance", email: "elena@vance.studio", role: "Admin", dept: "Studio", status: "Active" },
    { id: "mem-o-1", ws: "ws-org", uid: demoUserId, name: "Elena Vance", email: "elena@acmecorp.io", role: "Admin", dept: "Engineering", status: "Active" },
    { id: "mem-o-2", ws: "ws-org", uid: null, name: "Marcus Sterling", email: "marcus@acmecorp.io", role: "Manager", dept: "Operations", status: "Active" },
    { id: "mem-o-3", ws: "ws-org", uid: null, name: "Priya Sharma", email: "priya@acmecorp.io", role: "Manager", dept: "Marketing", status: "Active" },
    { id: "mem-o-4", ws: "ws-org", uid: null, name: "Devon Brooks", email: "devon@acmecorp.io", role: "Member", dept: "Engineering", status: "Active" },
    { id: "mem-o-5", ws: "ws-org", uid: null, name: "Chloe Chen", email: "chloe@acmecorp.io", role: "Member", dept: "Marketing", status: "Active" },
    { id: "mem-o-6", ws: "ws-org", uid: null, name: "Liam O'Connor", email: "liam@acmecorp.io", role: "Member", dept: "Operations", status: "Active" },
  ];

  for (const m of members) {
    await db.execute(
      `INSERT INTO workspace_members (id, workspace_id, user_id, name, email, role, department, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [m.id, m.ws, m.uid, m.name, m.email, m.role, m.dept, m.status, nowIso]
    );
  }

  // Clients (Professional mode)
  const clients = [
    { id: "cli-1", ws: "ws-pro", name: "Vanguard Labs", project: "Design System v2", rate: 145, status: "Active" },
    { id: "cli-2", ws: "ws-pro", name: "Kestrel Fintech", project: "Core Ledger UI", rate: 165, status: "Active" },
    { id: "cli-3", ws: "ws-pro", name: "Nordic Roasters", project: "Headless Commerce", rate: 130, status: "Active" },
  ];

  for (const cl of clients) {
    await db.execute(
      `INSERT INTO clients (id, workspace_id, name, project_name, hourly_rate, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cl.id, cl.ws, cl.name, cl.project, cl.rate, cl.status, nowIso]
    );
  }

  // Expenses across all 3 workspaces (historical 5 months + rich current month)
  const expenses = [
    // --- PERSONAL WALLET ---
    { id: "exp-p-01", ws: "ws-personal", cat: "cat-p-housing", mem: "mem-p-1", cli: null, merchant: "Metro Lofts LLC", desc: "Monthly apartment lease", amount: 1650.0, date: monthDay(now, 0, 1), status: "Approved", tax: 0, bill: 0, receipt: "azure://personal-receipts/lease-dec.pdf", notes: "Auto-debit rent payment", policy: "Passed" },
    { id: "exp-p-02", ws: "ws-personal", cat: "cat-p-housing", mem: "mem-p-1", cli: null, merchant: "ConEdison Grid", desc: "Electric & fiber utilities", amount: 138.4, date: monthDay(now, 0, 3), status: "Approved", tax: 0, bill: 0, receipt: "azure://personal-receipts/coned-util.pdf", notes: "Winter tier usage", policy: "Passed" },
    { id: "exp-p-03", ws: "ws-personal", cat: "cat-p-dining", mem: "mem-p-1", cli: null, merchant: "Whole Foods Market", desc: "Weekly groceries", amount: 184.25, date: addDays(now, -2), status: "Approved", tax: 0, bill: 0, receipt: "azure://personal-receipts/wfm-9821.jpg", notes: "Produce and pantry restock", policy: "Passed" },
    { id: "exp-p-04", ws: "ws-personal", cat: "cat-p-dining", mem: "mem-p-1", cli: null, merchant: "Blue Bottle Coffee", desc: "Coffee beans & espresso", amount: 42.5, date: addDays(now, -5), status: "Approved", tax: 0, bill: 0, receipt: "", notes: "Single origin bags", policy: "Passed" },
    { id: "exp-p-05", ws: "ws-personal", cat: "cat-p-dining", mem: "mem-p-1", cli: null, merchant: "Osteria Mozza", desc: "Weekend dinner", amount: 368.0, date: addDays(now, -7), status: "Approved", tax: 0, bill: 0, receipt: "azure://personal-receipts/osteria.jpg", notes: "Anniversary dinner — pushed dining over budget", policy: "Passed" },
    { id: "exp-p-06", ws: "ws-personal", cat: "cat-p-travel", mem: "mem-p-1", cli: null, merchant: "Uber Trip", desc: "Airport transfer", amount: 64.8, date: addDays(now, -4), status: "Approved", tax: 0, bill: 0, receipt: "azure://personal-receipts/uber-jfk.pdf", notes: "Late evening ride", policy: "Passed" },
    { id: "exp-p-07", ws: "ws-personal", cat: "cat-p-health", mem: "mem-p-1", cli: null, merchant: "Equinox Club", desc: "Monthly membership & recovery", amount: 185.0, date: monthDay(now, 0, 2), status: "Approved", tax: 0, bill: 0, receipt: "azure://personal-receipts/equinox.pdf", notes: "All-access pass", policy: "Passed" },
    { id: "exp-p-08", ws: "ws-personal", cat: "cat-p-software", mem: "mem-p-1", cli: null, merchant: "Apple Services", desc: "iCloud+ 2TB & AppleCare", amount: 29.99, date: addDays(now, -3), status: "Approved", tax: 0, bill: 0, receipt: "azure://personal-receipts/apple-inv.pdf", notes: "Monthly storage", policy: "Passed" },
    // Personal History (past 5 months for trend chart)
    { id: "exp-p-h1", ws: "ws-personal", cat: "cat-p-housing", mem: "mem-p-1", cli: null, merchant: "Metro Lofts + Utilities", desc: "Monthly living baseline", amount: 2310.0, date: monthDay(now, 5, 14), status: "Approved", tax: 0, bill: 0, receipt: "", notes: "Historical baseline", policy: "Passed" },
    { id: "exp-p-h2", ws: "ws-personal", cat: "cat-p-housing", mem: "mem-p-1", cli: null, merchant: "Metro Lofts + Travel", desc: "Summer living + flight", amount: 2740.0, date: monthDay(now, 4, 15), status: "Approved", tax: 0, bill: 0, receipt: "", notes: "Summer getaway month", policy: "Passed" },
    { id: "exp-p-h3", ws: "ws-personal", cat: "cat-p-housing", mem: "mem-p-1", cli: null, merchant: "Metro Lofts + Living", desc: "Monthly living baseline", amount: 2290.0, date: monthDay(now, 3, 12), status: "Approved", tax: 0, bill: 0, receipt: "", notes: "Historical baseline", policy: "Passed" },
    { id: "exp-p-h4", ws: "ws-personal", cat: "cat-p-housing", mem: "mem-p-1", cli: null, merchant: "Metro Lofts + Living", desc: "Monthly living + dental", amount: 2560.0, date: monthDay(now, 2, 18), status: "Approved", tax: 0, bill: 0, receipt: "", notes: "Annual checkup included", policy: "Passed" },
    { id: "exp-p-h5", ws: "ws-personal", cat: "cat-p-housing", mem: "mem-p-1", cli: null, merchant: "Metro Lofts + Living", desc: "Monthly living baseline", amount: 2415.0, date: monthDay(now, 1, 16), status: "Approved", tax: 0, bill: 0, receipt: "", notes: "Last month total", policy: "Passed" },

    // --- FREELANCE STUDIO (PROFESSIONAL) ---
    { id: "exp-f-01", ws: "ws-pro", cat: "cat-f-subcontractors", mem: "mem-f-1", cli: "cli-1", merchant: "Kieran Voss Design", desc: "Iconography sprint for Design System v2", amount: 1450.0, date: addDays(now, -1), status: "Approved", tax: 1, bill: 1, receipt: "azure://studio-receipts/inv-voss-104.pdf", notes: "Billable pass-through to Vanguard Labs", policy: "Passed" },
    { id: "exp-f-02", ws: "ws-pro", cat: "cat-f-hardware", mem: "mem-f-1", cli: "cli-2", merchant: "Apple Store Fifth Ave", desc: "Studio Display calibration & Thunderbolt dock", amount: 920.0, date: addDays(now, -3), status: "Approved", tax: 1, bill: 0, receipt: "azure://studio-receipts/apple-pro-dock.pdf", notes: "Section 179 hardware deduction (over Hardware budget)", policy: "Passed" },
    { id: "exp-f-03", ws: "ws-pro", cat: "cat-f-travel", mem: "mem-f-1", cli: "cli-2", merchant: "Amtrak Acela", desc: "NYC client workshop round-trip", amount: 298.0, date: addDays(now, -6), status: "Approved", tax: 1, bill: 1, receipt: "azure://studio-receipts/acela-883.pdf", notes: "Onsite architecture review with Kestrel Fintech", policy: "Passed" },
    { id: "exp-f-04", ws: "ws-pro", cat: "cat-f-saas", mem: "mem-f-1", cli: "cli-3", merchant: "Vercel Inc.", desc: "Staging bandwidth & preview deployments", amount: 112.0, date: addDays(now, -4), status: "Approved", tax: 1, bill: 1, receipt: "azure://studio-receipts/vercel-nov.pdf", notes: "Nordic Roasters commerce staging", policy: "Passed" },
    { id: "exp-f-05", ws: "ws-pro", cat: "cat-f-workspace", mem: "mem-f-1", cli: null, merchant: "Industrious Coworking", desc: "Dedicated studio desk", amount: 450.0, date: monthDay(now, 0, 1), status: "Approved", tax: 1, bill: 0, receipt: "azure://studio-receipts/industrious-dec.pdf", notes: "Home/studio office deduction", policy: "Passed" },
    { id: "exp-f-06", ws: "ws-pro", cat: "cat-f-saas", mem: "mem-f-1", cli: "cli-1", merchant: "Figma Organization", desc: "External guest seats for Vanguard", amount: 90.0, date: addDays(now, -8), status: "Approved", tax: 1, bill: 1, receipt: "azure://studio-receipts/figma-guests.pdf", notes: "Reimbursable client seat add-on", policy: "Passed" },
    { id: "exp-f-07", ws: "ws-pro", cat: "cat-f-travel", mem: "mem-f-1", cli: "cli-3", merchant: "The Hoxton Hotel", desc: "2-night stay for Nordic launch", amount: 440.0, date: monthDay(now, 1, 22), status: "Approved", tax: 1, bill: 1, receipt: "azure://studio-receipts/hoxton-stay.pdf", notes: "Approved travel expense", policy: "Passed" },
    // Pro History (past 5 months)
    { id: "exp-f-h1", ws: "ws-pro", cat: "cat-f-subcontractors", mem: "mem-f-1", cli: "cli-1", merchant: "Studio Operations", desc: "Monthly studio & contractor spend", amount: 2680.0, date: monthDay(now, 5, 14), status: "Approved", tax: 1, bill: 1, receipt: "", notes: "Historical studio ledger", policy: "Passed" },
    { id: "exp-f-h2", ws: "ws-pro", cat: "cat-f-subcontractors", mem: "mem-f-1", cli: "cli-2", merchant: "Studio Operations", desc: "Monthly studio & contractor spend", amount: 3120.0, date: monthDay(now, 4, 15), status: "Approved", tax: 1, bill: 1, receipt: "", notes: "Historical studio ledger", policy: "Passed" },
    { id: "exp-f-h3", ws: "ws-pro", cat: "cat-f-subcontractors", mem: "mem-f-1", cli: "cli-2", merchant: "Studio Operations", desc: "Monthly studio & contractor spend", amount: 2890.0, date: monthDay(now, 3, 11), status: "Approved", tax: 1, bill: 0, receipt: "", notes: "Historical studio ledger", policy: "Passed" },
    { id: "exp-f-h4", ws: "ws-pro", cat: "cat-f-subcontractors", mem: "mem-f-1", cli: "cli-3", merchant: "Studio Operations", desc: "Monthly studio & contractor spend", amount: 3540.0, date: monthDay(now, 2, 19), status: "Approved", tax: 1, bill: 1, receipt: "", notes: "Historical studio ledger", policy: "Passed" },
    { id: "exp-f-h5", ws: "ws-pro", cat: "cat-f-subcontractors", mem: "mem-f-1", cli: "cli-1", merchant: "Studio Operations", desc: "Monthly studio & contractor spend", amount: 2980.0, date: monthDay(now, 1, 14), status: "Approved", tax: 1, bill: 1, receipt: "", notes: "Historical studio ledger", policy: "Passed" },

    // --- ACME CORP (ORGANIZATION) ---
    { id: "exp-o-01", ws: "ws-org", cat: "cat-o-cloud", mem: "mem-o-1", cli: null, merchant: "Amazon Web Services", desc: "Production EKS clusters & RDS", amount: 5420.0, date: monthDay(now, 0, 2), status: "Approved", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/aws-inv-202612.pdf", notes: "US-East-1 production workload", policy: "Passed" },
    { id: "exp-o-02", ws: "ws-org", cat: "cat-o-saas", mem: "mem-o-2", cli: null, merchant: "Datadog Inc.", desc: "APM & Log ingestion overage", amount: 1890.0, date: addDays(now, -3), status: "Approved", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/datadog-nov.pdf", notes: "Approved infra observability", policy: "Passed" },
    { id: "exp-o-03", ws: "ws-org", cat: "cat-o-marketing", mem: "mem-o-3", cli: null, merchant: "LinkedIn Ads", desc: "Q4 Enterprise pipeline campaign", amount: 3150.0, date: addDays(now, -4), status: "Approved", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/linkedin-q4.pdf", notes: "VP Engineering targeting", policy: "Passed" },
    { id: "exp-o-04", ws: "ws-org", cat: "cat-o-ops", mem: "mem-o-6", cli: null, merchant: "Herman Miller", desc: "Ergonomic chairs for SF HQ", amount: 1740.0, date: addDays(now, -5), status: "Approved", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/hm-chairs.pdf", notes: "New hire onboarding batch (pushed Ops over budget)", policy: "Passed" },
    // Pending Employee Expense Claims for /approvals queue
    { id: "exp-o-05", ws: "ws-org", cat: "cat-o-travel", mem: "mem-o-4", cli: null, merchant: "Delta Air Lines", desc: "KubeCon flight — Seattle to Austin", amount: 842.5, date: addDays(now, -1), status: "Pending", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/delta-devon-774.pdf", notes: "Main cabin flexible fare booked 10 days prior", policy: "Passed" },
    { id: "exp-o-06", ws: "ws-org", cat: "cat-o-travel", mem: "mem-o-4", cli: null, merchant: "Fairmont Austin", desc: "3-night conference hotel + resort fee", amount: 1290.0, date: addDays(now, -1), status: "Pending", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/fairmont-austin.pdf", notes: "Rate exceeds $350/night corporate cap ($430/night)", policy: "Flagged" },
    { id: "exp-o-07", ws: "ws-org", cat: "cat-o-marketing", mem: "mem-o-5", cli: null, merchant: "Printify & MerchCo", desc: "Developer summit monochrome hoodies", amount: 960.0, date: addDays(now, -2), status: "Pending", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/merchco-inv.pdf", notes: "150 units for booth giveaway", policy: "Passed" },
    { id: "exp-o-08", ws: "ws-org", cat: "cat-o-cloud", mem: "mem-o-4", cli: null, merchant: "OpenAI API", desc: "Evaluation batch token top-up", amount: 450.0, date: addDays(now, 0), status: "Pending", tax: 1, bill: 0, receipt: "azure://acme-corp-vault/openai-eval.pdf", notes: "QA regression suite for Q4 release", policy: "Passed" },
    { id: "exp-o-09", ws: "ws-org", cat: "cat-o-ops", mem: "mem-o-6", cli: null, merchant: "Nobu Downtown", desc: "Vendor dinner — unapproved guests", amount: 615.0, date: addDays(now, -6), status: "Rejected", tax: 0, bill: 0, receipt: "", notes: "Missing itemized receipt & exceeds meal limit", policy: "Flagged" },
    // Org History (past 5 months)
    { id: "exp-o-h1", ws: "ws-org", cat: "cat-o-cloud", mem: "mem-o-1", cli: null, merchant: "Consolidated Org Spend", desc: "Monthly infrastructure & ops", amount: 11850.0, date: monthDay(now, 5, 15), status: "Approved", tax: 1, bill: 0, receipt: "", notes: "Monthly close", policy: "Passed" },
    { id: "exp-o-h2", ws: "ws-org", cat: "cat-o-cloud", mem: "mem-o-1", cli: null, merchant: "Consolidated Org Spend", desc: "Monthly infrastructure & ops", amount: 13200.0, date: monthDay(now, 4, 15), status: "Approved", tax: 1, bill: 0, receipt: "", notes: "Monthly close", policy: "Passed" },
    { id: "exp-o-h3", ws: "ws-org", cat: "cat-o-cloud", mem: "mem-o-1", cli: null, merchant: "Consolidated Org Spend", desc: "Monthly infrastructure & ops", amount: 12490.0, date: monthDay(now, 3, 15), status: "Approved", tax: 1, bill: 0, receipt: "", notes: "Monthly close", policy: "Passed" },
    { id: "exp-o-h4", ws: "ws-org", cat: "cat-o-cloud", mem: "mem-o-1", cli: null, merchant: "Consolidated Org Spend", desc: "Monthly infrastructure & ops", amount: 14680.0, date: monthDay(now, 2, 15), status: "Approved", tax: 1, bill: 0, receipt: "", notes: "Q3 Summit month", policy: "Passed" },
    { id: "exp-o-h5", ws: "ws-org", cat: "cat-o-cloud", mem: "mem-o-1", cli: null, merchant: "Consolidated Org Spend", desc: "Monthly infrastructure & ops", amount: 13920.0, date: monthDay(now, 1, 15), status: "Approved", tax: 1, bill: 0, receipt: "", notes: "Monthly close", policy: "Passed" },
  ];

  for (const e of expenses) {
    await db.execute(
      `INSERT INTO expenses (id, workspace_id, category_id, member_id, client_id, merchant, description, amount, date, status, tax_deductible, billable, receipt_url, notes, policy_check, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        e.id,
        e.ws,
        e.cat,
        e.mem,
        e.cli,
        e.merchant,
        e.desc,
        e.amount,
        e.date,
        e.status,
        e.tax,
        e.bill,
        e.receipt,
        e.notes,
        e.policy,
        nowIso,
      ]
    );
  }

  // Subscriptions across all 3 workspaces (including upcoming 7-day renewals)
  const subscriptions = [
    // Personal
    { id: "sub-p-1", ws: "ws-personal", cat: "cat-p-software", name: "ChatGPT Plus", vendor: "OpenAI", amount: 20.0, cycle: "Monthly", next: addDays(now, 2), status: "Active", auto: 1 },
    { id: "sub-p-2", ws: "ws-personal", cat: "cat-p-software", name: "iCloud+ 2TB", vendor: "Apple", amount: 9.99, cycle: "Monthly", next: addDays(now, 5), status: "Active", auto: 1 },
    { id: "sub-p-3", ws: "ws-personal", cat: "cat-p-software", name: "Spotify Duo", vendor: "Spotify AB", amount: 16.99, cycle: "Monthly", next: addDays(now, 12), status: "Active", auto: 1 },
    { id: "sub-p-4", ws: "ws-personal", cat: "cat-p-health", name: "Whoop 4.0 Pro", vendor: "Whoop", amount: 239.0, cycle: "Annual", next: addDays(now, 6), status: "Active", auto: 1 },
    { id: "sub-p-5", ws: "ws-personal", cat: "cat-p-software", name: "NYTimes Digital", vendor: "NYT Co", amount: 17.0, cycle: "Monthly", next: addDays(now, 19), status: "Paused", auto: 0 },

    // Professional
    { id: "sub-f-1", ws: "ws-pro", cat: "cat-f-saas", name: "Figma Professional", vendor: "Figma", amount: 15.0, cycle: "Monthly", next: addDays(now, 1), status: "Active", auto: 1 },
    { id: "sub-f-2", ws: "ws-pro", cat: "cat-f-saas", name: "Vercel Pro", vendor: "Vercel", amount: 20.0, cycle: "Monthly", next: addDays(now, 4), status: "Active", auto: 1 },
    { id: "sub-f-3", ws: "ws-pro", cat: "cat-f-saas", name: "Adobe Creative Cloud", vendor: "Adobe", amount: 59.99, cycle: "Monthly", next: addDays(now, 6), status: "Active", auto: 1 },
    { id: "sub-f-4", ws: "ws-pro", cat: "cat-f-saas", name: "GitHub Copilot", vendor: "GitHub", amount: 100.0, cycle: "Annual", next: addDays(now, 15), status: "Active", auto: 1 },
    { id: "sub-f-5", ws: "ws-pro", cat: "cat-f-saas", name: "Linear Plus", vendor: "Linear", amount: 14.0, cycle: "Monthly", next: addDays(now, 21), status: "Active", auto: 1 },

    // Organization
    { id: "sub-o-1", ws: "ws-org", cat: "cat-o-saas", name: "GitHub Enterprise", vendor: "GitHub", amount: 1260.0, cycle: "Monthly", next: addDays(now, 2), status: "Active", auto: 1 },
    { id: "sub-o-2", ws: "ws-org", cat: "cat-o-saas", name: "Slack Business+", vendor: "Salesforce", amount: 675.0, cycle: "Monthly", next: addDays(now, 4), status: "Active", auto: 1 },
    { id: "sub-o-3", ws: "ws-org", cat: "cat-o-cloud", name: "Snowflake Standard", vendor: "Snowflake", amount: 1450.0, cycle: "Monthly", next: addDays(now, 6), status: "Active", auto: 1 },
    { id: "sub-o-4", ws: "ws-org", cat: "cat-o-saas", name: "Figma Organization", vendor: "Figma", amount: 5400.0, cycle: "Annual", next: addDays(now, 14), status: "Active", auto: 1 },
    { id: "sub-o-5", ws: "ws-org", cat: "cat-o-marketing", name: "HubSpot Marketing", vendor: "HubSpot", amount: 890.0, cycle: "Monthly", next: addDays(now, 18), status: "Active", auto: 1 },
    { id: "sub-o-6", ws: "ws-org", cat: "cat-o-saas", name: "Notion Enterprise", vendor: "Notion Labs", amount: 320.0, cycle: "Quarterly", next: addDays(now, 24), status: "Paused", auto: 0 },
  ];

  for (const s of subscriptions) {
    await db.execute(
      `INSERT INTO subscriptions (id, workspace_id, category_id, name, vendor, amount, billing_cycle, next_billing_date, status, auto_renew, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.ws, s.cat, s.name, s.vendor, s.amount, s.cycle, s.next, s.status, s.auto, nowIso]
    );
  }
}
