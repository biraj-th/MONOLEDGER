"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, Receipt, Repeat, ShieldAlert, FileCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { SpendingTrendChart, CategoryBarChart } from "@/components/Charts";
import { StatusDot, statusToDot } from "@/components/StatusDot";
import { daysUntil, formatCurrency, monthlyEquivalent } from "@/lib/format";
import type { Expense, Subscription } from "@/lib/types";
import type { BudgetSummary } from "@/lib/repositories";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function DashboardPage() {
  const { activeWorkspace, activeWorkspaceId, refreshTrigger } = useWorkspace();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [budgets, setBudgets] = useState<BudgetSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [eRes, sRes, bRes] = await Promise.all([
          fetch(`/api/expenses?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
          fetch(`/api/subscriptions?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
          fetch(`/api/budgets?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
        ]);
        if (cancelled) return;
        if (eRes.ok) {
          const d = (await eRes.json()) as { expenses: Expense[] };
          setExpenses(d.expenses);
        }
        if (sRes.ok) {
          const d = (await sRes.json()) as { subscriptions: Subscription[] };
          setSubscriptions(d.subscriptions);
        }
        if (bRes.ok) {
          const d = (await bRes.json()) as { budgets: BudgetSummary[] };
          setBudgets(d.budgets);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId, refreshTrigger]);

  const currency = activeWorkspace?.currency ?? "USD";
  const mode = activeWorkspace?.mode ?? "Personal";

  const metrics = useMemo(() => {
    const now = new Date();
    const curYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevYM = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

    const validExpenses = expenses.filter((e) => e.status !== "Rejected");
    const currentMonthSpend = validExpenses
      .filter((e) => e.date.startsWith(curYM))
      .reduce((sum, e) => sum + e.amount, 0);
    const prevMonthSpend = validExpenses
      .filter((e) => e.date.startsWith(prevYM))
      .reduce((sum, e) => sum + e.amount, 0);

    const activeSubs = subscriptions.filter((s) => s.status === "Active");
    const subMonthlyRunRate = activeSubs.reduce(
      (sum, s) => sum + monthlyEquivalent(s.amount, s.billingCycle),
      0
    );

    const upcoming7Days = activeSubs
      .filter((s) => {
        const d = daysUntil(s.nextBillingDate);
        return d >= 0 && d <= 7;
      })
      .sort((a, b) => a.nextBillingDate.localeCompare(b.nextBillingDate));
    const upcoming7DaysTotal = upcoming7Days.reduce((sum, s) => sum + s.amount, 0);

    const pendingClaims = expenses.filter((e) => e.status === "Pending");
    const pendingTotal = pendingClaims.reduce((sum, e) => sum + e.amount, 0);

    const taxDeductibleTotal = validExpenses
      .filter((e) => e.taxDeductible)
      .reduce((sum, e) => sum + e.amount, 0);

    const totalBudgetLimit = budgets.reduce((sum, b) => sum + b.budgetLimit, 0);
    const totalBudgetRemaining = totalBudgetLimit - currentMonthSpend;

    // 6-Month Spending Trend
    const trendData: { label: string; amount: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const amt = validExpenses
        .filter((e) => e.date.startsWith(ym))
        .reduce((sum, e) => sum + e.amount, 0);
      trendData.push({ label: MONTH_NAMES[dt.getMonth()], amount: amt });
    }

    // Category Breakdown (current month + fallback all valid if empty)
    const catMap = new Map<string, number>();
    const monthValid = validExpenses.filter((e) => e.date.startsWith(curYM));
    const sourceForCat = monthValid.length > 0 ? monthValid : validExpenses;
    for (const e of sourceForCat) {
      const name = e.categoryName ?? "General";
      catMap.set(name, (catMap.get(name) ?? 0) + e.amount);
    }
    const categoryData = Array.from(catMap.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);

    const deltaPct =
      prevMonthSpend > 0
        ? Math.round(((currentMonthSpend - prevMonthSpend) / prevMonthSpend) * 100)
        : 0;

    return {
      currentMonthSpend,
      deltaPct,
      activeSubCount: activeSubs.length,
      subMonthlyRunRate,
      upcoming7Days,
      upcoming7DaysTotal,
      pendingCount: pendingClaims.length,
      pendingTotal,
      taxDeductibleTotal,
      totalBudgetRemaining,
      totalBudgetLimit,
      trendData,
      categoryData,
    };
  }, [expenses, subscriptions, budgets]);

  return (
    <AppShell
      title="Overview"
      subtitle={`${activeWorkspace?.name ?? "Workspace"} • Real-time monochrome financial ledger`}
    >
      {/* 4-Column Bento KPI Box Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {/* KPI 1: Total Monthly Spend */}
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4 hover:bg-[#141414] transition-colors">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            <span>Total Monthly Spend</span>
            <Receipt className="w-3.5 h-3.5 text-[#A1A1AA]" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold text-white font-mono-num tracking-tight">
            {loading ? "—" : formatCurrency(metrics.currentMonthSpend, currency)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
            <StatusDot variant={metrics.deltaPct > 10 ? "yellow" : "green"} />
            <span className="font-mono-num">
              {metrics.deltaPct >= 0 ? `+${metrics.deltaPct}%` : `${metrics.deltaPct}%`}
            </span>
            <span>vs prior month</span>
          </div>
        </div>

        {/* KPI 2: Active Subscriptions */}
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4 hover:bg-[#141414] transition-colors">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            <span>Active Subscriptions</span>
            <Repeat className="w-3.5 h-3.5 text-[#A1A1AA]" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white font-mono-num">
              {loading ? "—" : metrics.activeSubCount}
            </span>
            <span className="text-xs text-[#A1A1AA] font-mono-num">
              ({formatCurrency(metrics.subMonthlyRunRate, currency)}/mo)
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#A1A1AA]">
            <span className="flex items-center gap-1.5">
              <StatusDot variant="green" />
              Auto-renewing
            </span>
            <Link href="/subscriptions" className="text-white hover:underline inline-flex items-center gap-0.5">
              Manage <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* KPI 3: Upcoming Renewals (7 Days) */}
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4 hover:bg-[#141414] transition-colors">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            <span>Upcoming Renewals</span>
            <CalendarClock className="w-3.5 h-3.5 text-[#A1A1AA]" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white font-mono-num">
              {loading ? "—" : metrics.upcoming7Days.length}
            </span>
            <span className="text-xs text-[#A1A1AA] font-mono-num">
              {formatCurrency(metrics.upcoming7DaysTotal, currency)} due
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
            <StatusDot variant={metrics.upcoming7Days.length > 0 ? "yellow" : "green"} />
            <span>Within next 7 days</span>
          </div>
        </div>

        {/* KPI 4: Mode-specific */}
        {mode === "Organization" ? (
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4 hover:bg-[#141414] transition-colors">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              <span>Pending Approvals</span>
              <ShieldAlert className="w-3.5 h-3.5 text-[#A1A1AA]" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-white font-mono-num">
                {loading ? "—" : metrics.pendingCount}
              </span>
              <span className="text-xs text-[#A1A1AA] font-mono-num">
                ({formatCurrency(metrics.pendingTotal, currency)})
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span className="flex items-center gap-1.5">
                <StatusDot variant={metrics.pendingCount > 0 ? "yellow" : "green"} />
                Needs manager review
              </span>
              <Link href="/approvals" className="text-white hover:underline inline-flex items-center gap-0.5">
                Review <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ) : mode === "Professional" ? (
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4 hover:bg-[#141414] transition-colors">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              <span>Tax Deductible Total</span>
              <FileCheck className="w-3.5 h-3.5 text-[#A1A1AA]" />
            </div>
            <div className="mt-2.5 text-2xl font-semibold text-white font-mono-num">
              {loading ? "—" : formatCurrency(metrics.taxDeductibleTotal, currency)}
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span className="flex items-center gap-1.5">
                <StatusDot variant="green" />
                Schedule C eligible
              </span>
              <Link href="/clients" className="text-white hover:underline inline-flex items-center gap-0.5">
                Tax Report <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4 hover:bg-[#141414] transition-colors">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              <span>Budget Remaining</span>
              <FileCheck className="w-3.5 h-3.5 text-[#A1A1AA]" />
            </div>
            <div className="mt-2.5 text-2xl font-semibold text-white font-mono-num">
              {loading ? "—" : formatCurrency(metrics.totalBudgetRemaining, currency)}
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#A1A1AA]">
              <span className="flex items-center gap-1.5">
                <StatusDot
                  variant={metrics.totalBudgetRemaining < 0 ? "red" : "green"}
                />
                of {formatCurrency(metrics.totalBudgetLimit, currency)} cap
              </span>
              <Link href="/budgets" className="text-white hover:underline inline-flex items-center gap-0.5">
                Budgets <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 mb-6">
        <div className="xl:col-span-7 bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Spending Trend
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                6-month verified ledger outflow
              </p>
            </div>
            <span className="text-[11px] text-[#A1A1AA] font-mono-num border border-[#262626] bg-[#000000] px-2 py-1 rounded-[4px]">
              6M ROLLING
            </span>
          </div>
          <SpendingTrendChart data={metrics.trendData} currency={currency} />
        </div>

        <div className="xl:col-span-5 bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Category Breakdown
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Top spend allocation by category
              </p>
            </div>
            <Link
              href="/budgets"
              className="text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              Limits →
            </Link>
          </div>
          <CategoryBarChart data={metrics.categoryData} currency={currency} />
        </div>
      </div>

      {/* Bottom Split: Upcoming 7-Day Renewals + Recent Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Upcoming 7-Day Renewals
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Scheduled recurring charges
              </p>
            </div>
            <Link
              href="/subscriptions"
              className="text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              Calendar →
            </Link>
          </div>

          {metrics.upcoming7Days.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#A1A1AA] border border-dashed border-[#262626] rounded-[6px]">
              No active renewals scheduled in the next 7 days.
            </div>
          ) : (
            <div className="divide-y divide-[#262626] border border-[#262626] rounded-[6px] bg-[#000000]">
              {metrics.upcoming7Days.map((sub) => {
                const days = daysUntil(sub.nextBillingDate);
                return (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between px-3.5 py-3 hover:bg-[#141414] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <StatusDot variant="green" />
                        <span className="text-xs font-medium text-white truncate">
                          {sub.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A1A1AA] mt-0.5 pl-3.5">
                        {sub.vendor} • {sub.billingCycle}
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-3">
                      <div className="text-xs font-semibold text-white font-mono-num">
                        {formatCurrency(sub.amount, currency)}
                      </div>
                      <div className="text-[10px] text-[#A1A1AA] font-mono-num">
                        {days === 0 ? "Today" : `in ${days}d`} ({sub.nextBillingDate})
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-7 bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Recent Ledger Entries
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Latest recorded activity across {activeWorkspace?.name}
              </p>
            </div>
            <Link
              href="/expenses"
              className="text-xs text-[#A1A1AA] hover:text-white transition-colors"
            >
              Full Ledger →
            </Link>
          </div>

          <div className="overflow-x-auto border border-[#262626] rounded-[6px] bg-[#000000]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#262626] text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                  <th className="py-2.5 px-3 font-medium">Merchant</th>
                  <th className="py-2.5 px-3 font-medium">Category</th>
                  <th className="py-2.5 px-3 font-medium">Date</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262626]">
                {expenses.slice(0, 6).map((exp) => (
                  <tr
                    key={exp.id}
                    className="hover:bg-[#141414] transition-colors text-xs"
                  >
                    <td className="py-2.5 px-3 font-medium text-white">
                      <div>{exp.merchant}</div>
                      {exp.description && (
                        <div className="text-[10px] text-[#A1A1AA] truncate max-w-[200px]">
                          {exp.description}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[#A1A1AA]">
                      {exp.categoryName}
                    </td>
                    <td className="py-2.5 px-3 text-[#A1A1AA] font-mono-num">
                      {exp.date}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-white">
                        <StatusDot variant={statusToDot(exp.status)} />
                        {exp.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-white font-mono-num">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
