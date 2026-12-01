"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, List, Plus, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot } from "@/components/StatusDot";
import {
  annualEquivalent,
  formatCurrency,
  monthlyEquivalent,
} from "@/lib/format";
import type { BillingCycle, Subscription } from "@/lib/types";

export default function SubscriptionsPage() {
  const { activeWorkspace, activeWorkspaceId, categories, refreshTrigger, triggerRefresh } =
    useWorkspace();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [loading, setLoading] = useState(true);

  // Add modal
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [cycle, setCycle] = useState<BillingCycle>("Monthly");
  const [nextDate, setNextDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [categoryId, setCategoryId] = useState("");
  const [saving, setSaving] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/subscriptions?workspaceId=${activeWorkspaceId}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const d = (await res.json()) as { subscriptions: Subscription[] };
        setSubscriptions(d.subscriptions);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    void loadSubscriptions();
  }, [loadSubscriptions, refreshTrigger]);

  useEffect(() => {
    if (categories.length > 0 && !categoryId) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const currency = activeWorkspace?.currency ?? "USD";

  const totals = useMemo(() => {
    const active = subscriptions.filter((s) => s.status === "Active");
    const monthly = active.reduce(
      (sum, s) => sum + monthlyEquivalent(s.amount, s.billingCycle),
      0
    );
    const annualized = active.reduce(
      (sum, s) => sum + annualEquivalent(s.amount, s.billingCycle),
      0
    );
    return { activeCount: active.length, monthly, annualized };
  }, [subscriptions]);

  async function toggleStatus(sub: Subscription) {
    const nextStatus = sub.status === "Active" ? "Paused" : "Active";
    await fetch(`/api/subscriptions/${sub.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    triggerRefresh();
    await loadSubscriptions();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/subscriptions/${id}`, { method: "DELETE" });
    triggerRefresh();
    await loadSubscriptions();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspaceId || !name.trim() || !vendor.trim() || !Number(amount)) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          categoryId: categoryId || categories[0]?.id,
          name: name.trim(),
          vendor: vendor.trim(),
          amount: Number(amount),
          billingCycle: cycle,
          nextBillingDate: nextDate,
          status: "Active",
          autoRenew: true,
        }),
      });
      if (res.ok) {
        setName("");
        setVendor("");
        setAmount("");
        setModalOpen(false);
        triggerRefresh();
        await loadSubscriptions();
      }
    } finally {
      setSaving(false);
    }
  }

  // Monthly calendar grid computation for current month
  const calendar = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const ymPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
    const monthLabel = now.toLocaleString("en-US", {
      month: "long",
      year: "numeric",
    });

    const cells: { day: number | null; ymd: string; subs: Subscription[] }[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, ymd: "", subs: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = `${ymPrefix}-${String(d).padStart(2, "0")}`;
      const daySubs = subscriptions.filter((s) => {
        if (s.nextBillingDate === ymd) return true;
        // Also highlight day-of-month recurrence if monthly
        const subDay = Number(s.nextBillingDate.split("-")[2]);
        return s.billingCycle === "Monthly" && subDay === d;
      });
      cells.push({ day: d, ymd, subs: daySubs });
    }
    return { monthLabel, cells };
  }, [subscriptions]);

  return (
    <AppShell
      title="Subscriptions"
      subtitle="Recurring software, infrastructure & membership commitments"
      actions={
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-0.5">
            <button
              type="button"
              onClick={() => setView("list")}
              className={`h-7 px-2.5 rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                view === "list"
                  ? "bg-white text-black font-bold"
                  : "text-[#A1A1AA] hover:text-white"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setView("calendar")}
              className={`h-7 px-2.5 rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                view === "calendar"
                  ? "bg-white text-black font-bold"
                  : "text-[#A1A1AA] hover:text-white"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subscription</span>
          </button>
        </div>
      }
    >
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            Monthly Recurring Cost
          </div>
          <div className="mt-2 text-2xl font-semibold text-white font-mono-num">
            {formatCurrency(totals.monthly, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#A1A1AA]">
            Normalized monthly run rate
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            Annualized Commitment
          </div>
          <div className="mt-2 text-2xl font-semibold text-white font-mono-num">
            {formatCurrency(totals.annualized, currency)}
          </div>
          <div className="mt-1 text-[11px] text-[#A1A1AA]">
            Projected 12-month spend
          </div>
        </div>
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
            Active Subscriptions
          </div>
          <div className="mt-2 text-2xl font-semibold text-white font-mono-num">
            {totals.activeCount} / {subscriptions.length}
          </div>
          <div className="mt-1 text-[11px] text-[#A1A1AA]">
            Toggle below to pause renewals
          </div>
        </div>
      </div>

      {view === "list" ? (
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#262626] text-[10px] uppercase tracking-wider text-[#A1A1AA] bg-[#000000]">
                  <th className="py-3 px-4 font-medium">Service</th>
                  <th className="py-3 px-4 font-medium">Cycle</th>
                  <th className="py-3 px-4 font-medium">Next Billing</th>
                  <th className="py-3 px-4 font-medium text-right">Billed Amount</th>
                  <th className="py-3 px-4 font-medium text-right">Monthly Eq.</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Toggle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262626]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-[#A1A1AA]">
                      Loading subscriptions...
                    </td>
                  </tr>
                ) : (
                  subscriptions.map((sub) => (
                    <tr
                      key={sub.id}
                      className="hover:bg-[#141414] transition-colors text-xs"
                    >
                      <td className="py-3 px-4">
                        <div className="font-medium text-white">{sub.name}</div>
                        <div className="text-[11px] text-[#A1A1AA]">
                          {sub.vendor} • {sub.categoryName}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 text-[11px] bg-[#000000] border border-[#262626] rounded-[4px] text-[#A1A1AA]">
                          {sub.billingCycle}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#A1A1AA] font-mono-num">
                        {sub.nextBillingDate}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-white font-mono-num">
                        {formatCurrency(sub.amount, currency)}
                      </td>
                      <td className="py-3 px-4 text-right text-[#A1A1AA] font-mono-num">
                        {formatCurrency(
                          monthlyEquivalent(sub.amount, sub.billingCycle),
                          currency
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 text-white">
                          <StatusDot
                            variant={sub.status === "Active" ? "green" : "yellow"}
                          />
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void toggleStatus(sub)}
                            aria-label={`Toggle ${sub.name}`}
                            className={`w-9 h-5 rounded-full border transition-colors relative ${
                              sub.status === "Active"
                                ? "bg-white border-white"
                                : "bg-[#000000] border-[#262626]"
                            }`}
                          >
                            <span
                              className={`block w-3.5 h-3.5 rounded-full transition-transform ${
                                sub.status === "Active"
                                  ? "bg-black translate-x-[18px]"
                                  : "bg-[#A1A1AA] translate-x-[2px]"
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(sub.id)}
                            className="p-1 text-[#A1A1AA] hover:text-[#EF4444] transition-colors"
                            aria-label={`Delete ${sub.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Monthly Calendar Grid View */
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">
              {calendar.monthLabel} — Billing Schedule
            </h2>
            <span className="text-[11px] text-[#A1A1AA] font-mono-num">
              Exact renewal dates
            </span>
          </div>
          <div className="grid grid-cols-7 gap-px bg-[#262626] border border-[#262626] rounded-[6px] overflow-hidden">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                className="bg-[#000000] py-2 px-2 text-[10px] uppercase tracking-wider text-[#A1A1AA] text-center font-medium"
              >
                {d}
              </div>
            ))}
            {calendar.cells.map((cell, idx) => (
              <div
                key={idx}
                className="bg-[#0A0A0A] min-h-[92px] p-2 flex flex-col gap-1 hover:bg-[#141414] transition-colors"
              >
                {cell.day !== null && (
                  <>
                    <span className="text-[11px] font-mono-num text-[#A1A1AA]">
                      {String(cell.day).padStart(2, "0")}
                    </span>
                    <div className="space-y-1">
                      {cell.subs.map((s) => (
                        <div
                          key={s.id}
                          className="px-1.5 py-1 bg-[#000000] border border-[#262626] rounded-[4px] text-[10px]"
                        >
                          <div className="flex items-center gap-1 text-white font-medium truncate">
                            <StatusDot
                              variant={s.status === "Active" ? "green" : "yellow"}
                            />
                            <span className="truncate">{s.name}</span>
                          </div>
                          <div className="text-[#A1A1AA] font-mono-num pl-2.5">
                            {formatCurrency(s.amount, currency)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* + Add Subscription Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
              <h2 className="text-sm font-semibold text-white">
                Add Subscription
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Service Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Linear Pro"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Vendor
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Linear"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Amount ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="29.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Billing Cycle
                  </label>
                  <select
                    value={cycle}
                    onChange={(e) => setCycle(e.target.value as BillingCycle)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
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
                    Next Billing Date
                  </label>
                  <input
                    type="date"
                    required
                    value={nextDate}
                    onChange={(e) => setNextDate(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-xs rounded-[6px] hover:bg-[#141414]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Subscription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
