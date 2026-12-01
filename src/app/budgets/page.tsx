"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Pencil, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot } from "@/components/StatusDot";
import { formatCurrency } from "@/lib/format";
import type { BudgetSummary } from "@/lib/repositories";

export default function BudgetsPage() {
  const { activeWorkspace, activeWorkspaceId, refreshTrigger, triggerRefresh } =
    useWorkspace();
  const [budgets, setBudgets] = useState<BudgetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<BudgetSummary | null>(null);
  const [limitInput, setLimitInput] = useState("");
  const [saving, setSaving] = useState(false);

  const loadBudgets = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/budgets?workspaceId=${activeWorkspaceId}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = (await res.json()) as { budgets: BudgetSummary[] };
        setBudgets(d.budgets);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    void loadBudgets();
  }, [loadBudgets, refreshTrigger]);

  const currency = activeWorkspace?.currency ?? "USD";

  const totalLimit = budgets.reduce((s, b) => s + b.budgetLimit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalRemaining = totalLimit - totalSpent;

  async function handleSaveLimit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/budgets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: editing.id,
          budgetLimit: Number(limitInput),
        }),
      });
      if (res.ok) {
        setEditing(null);
        triggerRefresh();
        await loadBudgets();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Budgets & Limits"
      subtitle="Monthly category caps, utilization tracking & overspend alerts"
    >
      {/* Overall Budget Summary Bar */}
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              Total Monthly Allocation
            </div>
            <div className="text-xl font-semibold text-white font-mono-num mt-1">
              {formatCurrency(totalSpent, currency)}{" "}
              <span className="text-xs text-[#A1A1AA] font-normal">
                / {formatCurrency(totalLimit, currency)}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              Net Remaining
            </div>
            <div className="text-xl font-semibold text-white font-mono-num mt-1 flex items-center justify-end gap-2">
              <StatusDot variant={totalRemaining < 0 ? "red" : "green"} />
              <span>{formatCurrency(totalRemaining, currency)}</span>
            </div>
          </div>
        </div>
        <div className="h-2 w-full bg-[#141414] rounded-full overflow-hidden border border-[#262626]">
          <div
            className="h-full bg-white transition-all duration-300"
            style={{
              width: `${Math.min(
                100,
                totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0
              )}%`,
            }}
          />
        </div>
      </div>

      {/* Category Cards Grid */}
      {loading ? (
        <div className="py-12 text-center text-xs text-[#A1A1AA]">
          Loading category budgets...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {budgets.map((b) => {
            const pct = Math.min(100, b.percentUsed);
            return (
              <div
                key={b.id}
                className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 hover:bg-[#141414] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {b.name}
                      </h3>
                      <p className="text-[11px] text-[#A1A1AA] font-mono-num mt-0.5">
                        {b.transactionCount} entries this month
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {b.overBudget ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-semibold bg-[#000000] border border-[#262626] rounded-[4px] text-white">
                          <StatusDot variant="red" />
                          <AlertTriangle className="w-3 h-3 text-[#EF4444]" />
                          OVER BUDGET
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] bg-[#000000] border border-[#262626] rounded-[4px] text-[#A1A1AA]">
                          <StatusDot
                            variant={b.percentUsed > 85 ? "yellow" : "green"}
                          />
                          {b.percentUsed}%
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(b);
                          setLimitInput(String(b.budgetLimit));
                        }}
                        className="p-1.5 rounded-[4px] text-[#A1A1AA] hover:text-white hover:bg-[#000000] border border-transparent hover:border-[#262626]"
                        aria-label={`Edit ${b.name} budget`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Crisp white-on-dark progress bar */}
                  <div className="h-2 w-full bg-[#000000] border border-[#262626] rounded-full overflow-hidden mb-4">
                    <div
                      className={`h-full transition-all duration-300 ${
                        b.overBudget ? "bg-[#EF4444]" : "bg-white"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#262626] text-xs">
                  <div>
                    <div className="text-[10px] uppercase text-[#A1A1AA]">
                      Spent
                    </div>
                    <div className="font-semibold text-white font-mono-num mt-0.5">
                      {formatCurrency(b.spent, currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-[#A1A1AA]">
                      Limit
                    </div>
                    <div className="font-medium text-[#A1A1AA] font-mono-num mt-0.5">
                      {formatCurrency(b.budgetLimit, currency)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-[#A1A1AA]">
                      Remaining
                    </div>
                    <div
                      className={`font-semibold font-mono-num mt-0.5 ${
                        b.overBudget ? "text-[#EF4444]" : "text-white"
                      }`}
                    >
                      {formatCurrency(b.remaining, currency)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Budget Limit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
              <h2 className="text-sm font-semibold text-white">
                Edit Budget Limit
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveLimit} className="p-5 space-y-4">
              <div>
                <div className="text-xs text-[#A1A1AA] mb-2">
                  Category: <span className="text-white font-medium">{editing.name}</span>
                </div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Monthly Limit ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  required
                  value={limitInput}
                  onChange={(e) => setLimitInput(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white font-mono-num focus:outline-none focus:border-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="h-9 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-xs rounded-[6px] hover:bg-[#141414]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Update Cap"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
