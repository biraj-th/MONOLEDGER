"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Download,
  X,
  FileText,
  Trash2,
  Check,
  Tag,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot, statusToDot } from "@/components/StatusDot";
import { csvEscape, formatCurrency } from "@/lib/format";
import type { Expense, ExpenseStatus } from "@/lib/types";

export default function ExpensesPage() {
  const { activeWorkspace, activeWorkspaceId, categories, refreshTrigger, triggerRefresh } =
    useWorkspace();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [taxOnly, setTaxOnly] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Drawer state (420px slide-over)
  const [selected, setSelected] = useState<Expense | null>(null);
  const [editMerchant, setEditMerchant] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editStatus, setEditStatus] = useState<ExpenseStatus>("Approved");
  const [editTax, setEditTax] = useState(false);
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadExpenses = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ workspaceId: activeWorkspaceId });
      if (categoryFilter !== "ALL") params.set("categoryId", categoryFilter);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (taxOnly) params.set("taxDeductible", "true");
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      const res = await fetch(`/api/expenses?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = (await res.json()) as { expenses: Expense[] };
        setExpenses(d.expenses);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId, categoryFilter, statusFilter, taxOnly, fromDate, toDate]);

  useEffect(() => {
    void loadExpenses();
  }, [loadExpenses, refreshTrigger]);

  const filtered = useMemo(() => {
    if (!search.trim()) return expenses;
    const q = search.toLowerCase();
    return expenses.filter(
      (e) =>
        e.merchant.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        (e.categoryName ?? "").toLowerCase().includes(q) ||
        (e.memberName ?? "").toLowerCase().includes(q) ||
        (e.clientName ?? "").toLowerCase().includes(q)
    );
  }, [expenses, search]);

  const currency = activeWorkspace?.currency ?? "USD";

  function openDrawer(exp: Expense) {
    setSelected(exp);
    setEditMerchant(exp.merchant);
    setEditAmount(String(exp.amount));
    setEditDate(exp.date);
    setEditCategoryId(exp.categoryId);
    setEditStatus(exp.status);
    setEditTax(exp.taxDeductible);
    setEditNotes(exp.notes);
  }

  async function handleSaveEdit() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/expenses/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant: editMerchant.trim(),
          amount: Number(editAmount),
          date: editDate,
          categoryId: editCategoryId,
          status: editStatus,
          taxDeductible: editTax,
          notes: editNotes,
        }),
      });
      if (res.ok) {
        const d = (await res.json()) as { expense: Expense };
        setSelected(d.expense);
        triggerRefresh();
        await loadExpenses();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/expenses/${selected.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSelected(null);
        triggerRefresh();
        await loadExpenses();
      }
    } finally {
      setSaving(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      "ID",
      "Date",
      "Merchant",
      "Description",
      "Category",
      "Amount",
      "Currency",
      "Status",
      "TaxDeductible",
      "Notes",
    ];
    const rows = filtered.map((e) =>
      [
        csvEscape(e.id),
        csvEscape(e.date),
        csvEscape(e.merchant),
        csvEscape(e.description),
        csvEscape(e.categoryName ?? ""),
        csvEscape(e.amount.toFixed(2)),
        csvEscape(currency),
        csvEscape(e.status),
        csvEscape(e.taxDeductible ? "Yes" : "No"),
        csvEscape(e.notes),
      ].join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `monoledger-${activeWorkspace?.id ?? "ledger"}-expenses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalFiltered = filtered
    .filter((e) => e.status !== "Rejected")
    .reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Expenses Ledger"
      subtitle={`${filtered.length} entries • Filtered total ${formatCurrency(totalFiltered, currency)}`}
      actions={
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] transition-colors inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      }
    >
      {/* Filter Toolbar */}
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-3 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <div className="lg:col-span-2 relative">
          <Search className="w-3.5 h-3.5 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search merchant, description, member..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-8 pr-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-white"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="h-9 px-2.5 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="h-9 px-2.5 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="Approved">Approved</option>
          <option value="Pending">Pending</option>
          <option value="Rejected">Rejected</option>
        </select>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="w-full h-9 px-2 bg-[#000000] border border-[#262626] rounded-[6px] text-[11px] text-white font-mono-num focus:outline-none focus:border-white"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="w-full h-9 px-2 bg-[#000000] border border-[#262626] rounded-[6px] text-[11px] text-white font-mono-num focus:outline-none focus:border-white"
          />
        </div>

        <button
          type="button"
          onClick={() => setTaxOnly((v) => !v)}
          className={`h-9 px-3 rounded-[6px] border text-xs font-medium transition-colors flex items-center justify-center gap-2 ${
            taxOnly
              ? "bg-white text-black border-white font-bold"
              : "bg-[#000000] text-[#A1A1AA] border-[#262626] hover:bg-[#141414] hover:text-white"
          }`}
        >
          <span>Tax Deductible</span>
        </button>
      </div>

      {/* Data Table */}
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#262626] text-[10px] uppercase tracking-wider text-[#A1A1AA] bg-[#000000]">
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Merchant</th>
                <th className="py-3 px-4 font-medium">Category</th>
                {activeWorkspace?.mode === "Organization" && (
                  <th className="py-3 px-4 font-medium">Member</th>
                )}
                {activeWorkspace?.mode === "Professional" && (
                  <th className="py-3 px-4 font-medium">Client</th>
                )}
                <th className="py-3 px-4 font-medium">Tax</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262626]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#A1A1AA]">
                    Loading ledger entries...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#A1A1AA]">
                    No expenses match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((exp) => (
                  <tr
                    key={exp.id}
                    onClick={() => openDrawer(exp)}
                    className={`cursor-pointer transition-colors text-xs ${
                      selected?.id === exp.id
                        ? "bg-[#141414]"
                        : "hover:bg-[#141414]"
                    }`}
                  >
                    <td className="py-3 px-4 text-[#A1A1AA] font-mono-num whitespace-nowrap">
                      {exp.date}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{exp.merchant}</div>
                      {exp.description && (
                        <div className="text-[11px] text-[#A1A1AA] truncate max-w-[260px]">
                          {exp.description}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 text-[11px] bg-[#000000] border border-[#262626] rounded-[4px] text-[#A1A1AA]">
                        {exp.categoryName}
                      </span>
                    </td>
                    {activeWorkspace?.mode === "Organization" && (
                      <td className="py-3 px-4 text-[#A1A1AA]">
                        {exp.memberName ?? "—"}
                      </td>
                    )}
                    {activeWorkspace?.mode === "Professional" && (
                      <td className="py-3 px-4 text-[#A1A1AA]">
                        {exp.clientName ?? "Internal"}
                      </td>
                    )}
                    <td className="py-3 px-4 text-[#A1A1AA]">
                      {exp.taxDeductible ? (
                        <span className="text-[11px] text-white font-mono-num">
                          DEDUCTIBLE
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#52525B]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 text-white">
                        <StatusDot variant={statusToDot(exp.status)} />
                        {exp.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-white font-mono-num whitespace-nowrap">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 420px Right Slide-Over Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
          <div
            className="flex-1"
            onClick={() => setSelected(null)}
            aria-hidden="true"
          />
          <aside className="w-[420px] max-w-full h-full bg-[#0A0A0A] border-l border-[#262626] flex flex-col overflow-y-auto">
            <div className="h-[56px] px-5 border-b border-[#262626] flex items-center justify-between shrink-0">
              <div>
                <div className="text-xs font-semibold text-white">
                  Entry Detail
                </div>
                <div className="text-[10px] text-[#A1A1AA] font-mono-num">
                  {selected.id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-[6px] text-[#A1A1AA] hover:text-white hover:bg-[#141414]"
                aria-label="Close detail drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 flex-1">
              {/* Receipt Preview Placeholder */}
              <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Receipt Vault Preview
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#A1A1AA]">
                    <ShieldCheck className="w-3 h-3 text-white" />
                    Azure Blob
                  </span>
                </div>
                <div className="border border-dashed border-[#262626] rounded-[4px] p-4 text-center space-y-2">
                  <div className="text-xs font-semibold text-white">
                    {selected.merchant}
                  </div>
                  <div className="text-lg font-bold text-white font-mono-num">
                    {formatCurrency(selected.amount, currency)}
                  </div>
                  <div className="text-[10px] text-[#A1A1AA] font-mono-num break-all">
                    {selected.receiptUrl || "No digital receipt attached"}
                  </div>
                </div>
              </div>

              {/* Category Tags & Metadata */}
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#000000] border border-[#262626] rounded-[4px] text-[11px] text-white">
                  <Tag className="w-3 h-3 text-[#A1A1AA]" />
                  {selected.categoryName}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#000000] border border-[#262626] rounded-[4px] text-[11px] text-white">
                  <StatusDot variant={statusToDot(selected.status)} />
                  {selected.status}
                </span>
                {selected.taxDeductible && (
                  <span className="inline-flex items-center px-2.5 py-1 bg-[#000000] border border-[#262626] rounded-[4px] text-[11px] text-white font-mono-num">
                    TAX DEDUCTIBLE
                  </span>
                )}
              </div>

              {/* Editable Fields */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Merchant
                  </label>
                  <input
                    type="text"
                    value={editMerchant}
                    onChange={(e) => setEditMerchant(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                      Amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                      Category
                    </label>
                    <select
                      value={editCategoryId}
                      onChange={(e) => setEditCategoryId(e.target.value)}
                      className="w-full h-9 px-2.5 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                      Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as ExpenseStatus)}
                      className="w-full h-9 px-2.5 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                    >
                      <option value="Approved">Approved</option>
                      <option value="Pending">Pending</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#A1A1AA] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={editTax}
                    onChange={(e) => setEditTax(e.target.checked)}
                    className="w-4 h-4 accent-white"
                  />
                  Tax Deductible Expense
                </label>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Add audit notes or justification..."
                    className="w-full p-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-white"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#262626] flex items-center justify-between gap-2 bg-[#000000] shrink-0">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="h-9 px-3 bg-[#0A0A0A] border border-[#262626] text-[#EF4444] text-xs font-medium rounded-[6px] hover:bg-[#141414] inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveEdit()}
                className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
