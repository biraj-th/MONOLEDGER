"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Briefcase, Download, FileSpreadsheet, Plus, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot } from "@/components/StatusDot";
import { csvEscape, formatCurrency } from "@/lib/format";
import type { Client, Expense } from "@/lib/types";

export default function ClientsPage() {
  const {
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    refreshTrigger,
    triggerRefresh,
  } = useWorkspace();
  const [clients, setClients] = useState<Client[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [taxReportOpen, setTaxReportOpen] = useState(false);
  const [addClientOpen, setAddClientOpen] = useState(false);

  const [clientName, setClientName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [hourlyRate, setHourlyRate] = useState("150");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const [cRes, eRes] = await Promise.all([
        fetch(`/api/clients?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
        fetch(`/api/expenses?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
      ]);
      if (cRes.ok) {
        const d = (await cRes.json()) as { clients: Client[] };
        setClients(d.clients);
      }
      if (eRes.ok) {
        const d = (await eRes.json()) as { expenses: Expense[] };
        setExpenses(d.expenses);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshTrigger]);

  const currency = activeWorkspace?.currency ?? "USD";

  const summary = useMemo(() => {
    const valid = expenses.filter((e) => e.status !== "Rejected");
    const billableTotal = valid
      .filter((e) => e.billable)
      .reduce((s, e) => s + e.amount, 0);
    const nonBillableTotal = valid
      .filter((e) => !e.billable)
      .reduce((s, e) => s + e.amount, 0);
    const taxDeductibleTotal = valid
      .filter((e) => e.taxDeductible)
      .reduce((s, e) => s + e.amount, 0);

    const byClient = clients.map((cl) => {
      const clExp = valid.filter((e) => e.clientId === cl.id);
      const billable = clExp
        .filter((e) => e.billable)
        .reduce((s, e) => s + e.amount, 0);
      const nonBillable = clExp
        .filter((e) => !e.billable)
        .reduce((s, e) => s + e.amount, 0);
      return {
        client: cl,
        billable,
        nonBillable,
        count: clExp.length,
      };
    });

    const byCategory = new Map<string, number>();
    for (const e of valid.filter((x) => x.taxDeductible)) {
      const cat = e.categoryName ?? "General";
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + e.amount);
    }

    return {
      billableTotal,
      nonBillableTotal,
      taxDeductibleTotal,
      byClient,
      deductibleByCategory: Array.from(byCategory.entries()),
    };
  }, [clients, expenses]);

  async function assignExpenseToClient(expenseId: string, clientId: string) {
    await fetch(`/api/expenses/${expenseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId: clientId || null }),
    });
    triggerRefresh();
    await loadData();
  }

  async function toggleBillable(expense: Expense) {
    await fetch(`/api/expenses/${expense.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ billable: !expense.billable }),
    });
    triggerRefresh();
    await loadData();
  }

  async function handleCreateClient(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspaceId || !clientName.trim() || !projectName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          name: clientName.trim(),
          projectName: projectName.trim(),
          hourlyRate: Number(hourlyRate),
        }),
      });
      if (res.ok) {
        setClientName("");
        setProjectName("");
        setAddClientOpen(false);
        triggerRefresh();
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  function downloadTaxCsv() {
    const header = ["Category", "DeductibleAmount", "Currency"].join(",");
    const rows = summary.deductibleByCategory.map(([cat, amt]) =>
      [csvEscape(cat), csvEscape(amt.toFixed(2)), csvEscape(currency)].join(",")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "monoledger-tax-summary-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (activeWorkspace && activeWorkspace.mode !== "Professional") {
    return (
      <AppShell title="Clients & Tax" subtitle="Professional mode feature">
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-8 text-center max-w-md mx-auto mt-10">
          <Briefcase className="w-8 h-8 text-[#A1A1AA] mx-auto mb-3" />
          <h2 className="text-sm font-semibold text-white">
            Professional Workspace Required
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1.5 mb-4">
            Client expense tracking and Schedule C tax summary reports are enabled in Professional workspaces like Freelance Studio.
          </p>
          <button
            type="button"
            onClick={() => setActiveWorkspaceId("ws-pro")}
            className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200"
          >
            Switch to Freelance Studio
          </button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Clients & Tax"
      subtitle="Billable pass-through expenses, project allocation & tax summary"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTaxReportOpen(true)}
            className="h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Generate Tax Summary Report</span>
          </button>
          <button
            type="button"
            onClick={() => setAddClientOpen(true)}
            className="h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Client</span>
          </button>
        </div>
      }
    >
      {/* Top Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            Billable Client Total
          </div>
          <div className="mt-2 text-2xl font-semibold text-white font-mono-num">
            {formatCurrency(summary.billableTotal, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#A1A1AA] flex items-center gap-1.5">
            <StatusDot variant="green" />
            Reimbursable pass-throughs
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            Non-Billable Overhead
          </div>
          <div className="mt-2 text-2xl font-semibold text-white font-mono-num">
            {formatCurrency(summary.nonBillableTotal, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#A1A1AA]">
            Internal studio & hardware
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            Tax Deductible Total
          </div>
          <div className="mt-2 text-2xl font-semibold text-white font-mono-num">
            {formatCurrency(summary.taxDeductibleTotal, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#A1A1AA]">
            Eligible write-off pool
          </div>
        </div>
      </div>

      {/* Client Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {summary.byClient.map(({ client, billable, nonBillable, count }) => (
          <div
            key={client.id}
            className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4 hover:bg-[#141414] transition-colors"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {client.name}
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  {client.projectName}
                </p>
              </div>
              <span className="text-[11px] font-mono-num text-[#A1A1AA] bg-[#000000] border border-[#262626] px-2 py-0.5 rounded-[4px]">
                {formatCurrency(client.hourlyRate, currency)}/hr
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-[#262626] text-xs">
              <div>
                <div className="text-[10px] uppercase text-[#A1A1AA]">
                  Billable
                </div>
                <div className="font-semibold text-white font-mono-num mt-0.5">
                  {formatCurrency(billable, currency)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-[#A1A1AA]">
                  Non-Billable
                </div>
                <div className="font-medium text-[#A1A1AA] font-mono-num mt-0.5">
                  {formatCurrency(nonBillable, currency)}
                </div>
              </div>
            </div>
            <div className="mt-2 text-[10px] text-[#A1A1AA] font-mono-num">
              {count} linked ledger items
            </div>
          </div>
        ))}
      </div>

      {/* Expense -> Client Assignment Table */}
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#262626] bg-[#000000] flex items-center justify-between">
          <h2 className="text-xs font-semibold text-white">
            Expense-to-Client Assignment
          </h2>
          <span className="text-[11px] text-[#A1A1AA]">
            Assign expenses or toggle billable status inline
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#262626] text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-4 font-medium">Merchant</th>
                <th className="py-2.5 px-4 font-medium">Assigned Client</th>
                <th className="py-2.5 px-4 font-medium">Billable</th>
                <th className="py-2.5 px-4 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262626]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#A1A1AA]">
                    Loading client expenses...
                  </td>
                </tr>
              ) : (
                expenses.slice(0, 12).map((exp) => (
                  <tr
                    key={exp.id}
                    className="hover:bg-[#141414] transition-colors text-xs"
                  >
                    <td className="py-2.5 px-4 text-[#A1A1AA] font-mono-num">
                      {exp.date}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-white">{exp.merchant}</div>
                      <div className="text-[11px] text-[#A1A1AA]">
                        {exp.categoryName}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        value={exp.clientId ?? ""}
                        onChange={(e) =>
                          void assignExpenseToClient(exp.id, e.target.value)
                        }
                        className="h-8 px-2 bg-[#000000] border border-[#262626] rounded-[4px] text-xs text-white focus:outline-none focus:border-white"
                      >
                        <option value="">Internal / Overhead</option>
                        {clients.map((cl) => (
                          <option key={cl.id} value={cl.id}>
                            {cl.name} ({cl.projectName})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => void toggleBillable(exp)}
                        className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-medium transition-colors ${
                          exp.billable
                            ? "bg-white text-black border-white font-bold"
                            : "bg-[#000000] text-[#A1A1AA] border-[#262626] hover:text-white"
                        }`}
                      >
                        {exp.billable ? "Billable" : "Non-Billable"}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-white font-mono-num">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tax Summary Report Modal */}
      {taxReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Schedule C Tax Summary Report
                </h2>
                <p className="text-[11px] text-[#A1A1AA]">
                  {activeWorkspace?.name} • {currency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTaxReportOpen(false)}
                className="p-1 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-3">
                  <div className="text-[10px] uppercase text-[#A1A1AA]">
                    Total Deductible
                  </div>
                  <div className="text-lg font-semibold text-white font-mono-num mt-1">
                    {formatCurrency(summary.taxDeductibleTotal, currency)}
                  </div>
                </div>
                <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-3">
                  <div className="text-[10px] uppercase text-[#A1A1AA]">
                    Billable Reimbursements
                  </div>
                  <div className="text-lg font-semibold text-white font-mono-num mt-1">
                    {formatCurrency(summary.billableTotal, currency)}
                  </div>
                </div>
              </div>

              <div className="border border-[#262626] rounded-[6px] bg-[#000000] divide-y divide-[#262626]">
                {summary.deductibleByCategory.map(([cat, amt]) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-white">{cat}</span>
                    <span className="font-semibold text-white font-mono-num">
                      {formatCurrency(amt, currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTaxReportOpen(false)}
                  className="h-9 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-xs rounded-[6px] hover:bg-[#141414]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={downloadTaxCsv}
                  className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Tax CSV</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      {addClientOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
              <h2 className="text-sm font-semibold text-white">
                Add Client & Project
              </h2>
              <button
                type="button"
                onClick={() => setAddClientOpen(false)}
                className="p-1 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateClient} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Client Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Obsidian AI"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Platform Redesign"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Hourly Rate ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setAddClientOpen(false)}
                  className="h-9 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-xs rounded-[6px] hover:bg-[#141414]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Create Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
