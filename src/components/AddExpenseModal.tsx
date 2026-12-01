"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useWorkspace } from "./WorkspaceProvider";
import type { ExpenseStatus } from "@/lib/types";

interface AddExpenseModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export function AddExpenseModal({
  open,
  onClose,
  onCreated,
}: AddExpenseModalProps) {
  const { activeWorkspace, categories, clients, members, triggerRefresh } =
    useWorkspace();
  const [merchant, setMerchant] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [categoryId, setCategoryId] = useState("");
  const [clientId, setClientId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [status, setStatus] = useState<ExpenseStatus>("Approved");
  const [taxDeductible, setTaxDeductible] = useState(false);
  const [billable, setBillable] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (categories.length > 0 && !categoryId) {
      setCategoryId(categories[0].id);
    }
    if (activeWorkspace?.mode === "Professional") {
      setTaxDeductible(true);
    } else {
      setTaxDeductible(false);
    }
    if (activeWorkspace?.mode === "Organization") {
      setStatus("Pending");
      if (members.length > 0 && !memberId) setMemberId(members[0].id);
    } else {
      setStatus("Approved");
    }
  }, [open, categories, activeWorkspace, members, categoryId, memberId]);

  if (!open || !activeWorkspace) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setError("");
    const numAmount = Number(amount);
    if (!merchant.trim() || !numAmount || numAmount <= 0 || !categoryId) {
      setError("Please fill in merchant, category, and a valid positive amount.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          categoryId,
          clientId: clientId || null,
          memberId: memberId || null,
          merchant: merchant.trim(),
          description: description.trim(),
          amount: numAmount,
          date,
          status,
          taxDeductible,
          billable,
          notes: notes.trim(),
        }),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setError(d.error ?? "Failed to create expense");
        return;
      }
      setMerchant("");
      setDescription("");
      setAmount("");
      setNotes("");
      setClientId("");
      setBillable(false);
      triggerRefresh();
      onCreated?.();
      onClose();
    } catch {
      setError("Network error while saving expense");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-lg bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">
              Record New Expense
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Workspace: {activeWorkspace.name} ({activeWorkspace.mode})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[6px] text-[#A1A1AA] hover:text-white hover:bg-[#141414] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="px-3 py-2 text-xs text-[#EF4444] bg-[#000000] border border-[#262626] rounded-[6px]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Merchant
              </label>
              <input
                type="text"
                required
                placeholder="e.g. AWS, Figma, Whole Foods"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white placeholder-[#52525B] focus:outline-none focus:border-white"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Amount ({activeWorkspace.currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white font-mono-num placeholder-[#52525B] focus:outline-none focus:border-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white focus:outline-none focus:border-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#0A0A0A]">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white font-mono-num focus:outline-none focus:border-white"
              />
            </div>
          </div>

          {activeWorkspace.mode === "Professional" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Client / Project
                </label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white focus:outline-none focus:border-white"
                >
                  <option value="">Internal / Overhead</option>
                  {clients.map((cl) => (
                    <option key={cl.id} value={cl.id} className="bg-[#0A0A0A]">
                      {cl.name} — {cl.projectName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={billable}
                    onChange={(e) => setBillable(e.target.checked)}
                    className="w-4 h-4 accent-white rounded border-[#262626] bg-black"
                  />
                  Billable to client
                </label>
              </div>
            </div>
          )}

          {activeWorkspace.mode === "Organization" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Submitted By
                </label>
                <select
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white focus:outline-none focus:border-white"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#0A0A0A]">
                      {m.name} ({m.department})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Initial Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white focus:outline-none focus:border-white"
                >
                  <option value="Pending">Pending Approval</option>
                  <option value="Approved">Pre-Approved</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
              Description / Notes
            </label>
            <input
              type="text"
              placeholder="Optional description or receipt memo"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white placeholder-[#52525B] focus:outline-none focus:border-white"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-[#A1A1AA] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={taxDeductible}
                onChange={(e) => setTaxDeductible(e.target.checked)}
                className="w-4 h-4 accent-white rounded border-[#262626] bg-black"
              />
              Mark as Tax Deductible
            </label>
            <span className="text-[11px] text-[#A1A1AA] font-mono-num">
              Vault: {activeWorkspace.storageContainer}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#262626]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 transition-colors disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
