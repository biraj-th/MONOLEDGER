"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  X as XIcon,
  FileText,
  ShieldCheck,
  ShieldAlert,
  Building2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot, statusToDot } from "@/components/StatusDot";
import { formatCurrency } from "@/lib/format";
import type { Expense } from "@/lib/types";

export default function ApprovalsPage() {
  const { activeWorkspace, activeWorkspaceId, setActiveWorkspaceId, refreshTrigger, triggerRefresh } =
    useWorkspace();
  const [claims, setClaims] = useState<Expense[]>([]);
  const [filter, setFilter] = useState<"Pending" | "ALL" | "Approved" | "Rejected">(
    "Pending"
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadClaims = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/approvals?workspaceId=${activeWorkspaceId}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = (await res.json()) as { claims: Expense[] };
        setClaims(d.claims);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims, refreshTrigger]);

  const visibleClaims = useMemo(() => {
    if (filter === "ALL") return claims;
    return claims.filter((c) => c.status === filter);
  }, [claims, filter]);

  const selectedClaim =
    visibleClaims.find((c) => c.id === selectedId) ?? visibleClaims[0] ?? null;

  useEffect(() => {
    if (selectedClaim) {
      setReviewNote(selectedClaim.notes ?? "");
    }
  }, [selectedClaim?.id]);

  const currency = activeWorkspace?.currency ?? "USD";

  async function handleDecision(decision: "Approved" | "Rejected") {
    if (!selectedClaim) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expenseId: selectedClaim.id,
          decision,
          notes: reviewNote,
        }),
      });
      if (res.ok) {
        triggerRefresh();
        await loadClaims();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (activeWorkspace && activeWorkspace.mode !== "Organization") {
    return (
      <AppShell title="Approvals Queue" subtitle="Organization mode feature">
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-8 text-center max-w-md mx-auto mt-10">
          <Building2 className="w-8 h-8 text-[#A1A1AA] mx-auto mb-3" />
          <h2 className="text-sm font-semibold text-white">
            Organization Workspace Required
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1.5 mb-4">
            The manager approval queue is active in Organization workspaces such as Acme Corp.
          </p>
          <button
            type="button"
            onClick={() => setActiveWorkspaceId("ws-org")}
            className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200"
          >
            Switch to Acme Corp
          </button>
        </div>
      </AppShell>
    );
  }

  const pendingCount = claims.filter((c) => c.status === "Pending").length;

  return (
    <AppShell
      title="Approvals Queue"
      subtitle={`${pendingCount} pending employee claims awaiting manager decision`}
      actions={
        <div className="inline-flex bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-0.5">
          {(["Pending", "ALL", "Approved", "Rejected"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`h-7 px-2.5 rounded-[4px] text-xs font-medium transition-colors ${
                filter === tab
                  ? "bg-white text-black font-bold"
                  : "text-[#A1A1AA] hover:text-white"
              }`}
            >
              {tab === "ALL" ? "All" : tab}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
        {/* Left List of Employee Expense Claims */}
        <div className="lg:col-span-5 bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#262626] bg-[#000000] flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#A1A1AA] font-medium">
              Claim Queue ({visibleClaims.length})
            </span>
            <span className="text-[11px] text-[#A1A1AA] font-mono-num">
              Sort: Pending first
            </span>
          </div>

          <div className="divide-y divide-[#262626] overflow-y-auto flex-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#A1A1AA]">
                Loading claims...
              </div>
            ) : visibleClaims.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#A1A1AA]">
                No claims in {filter} queue.
              </div>
            ) : (
              visibleClaims.map((claim) => {
                const active = selectedClaim?.id === claim.id;
                return (
                  <button
                    key={claim.id}
                    type="button"
                    onClick={() => setSelectedId(claim.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                      active ? "bg-[#141414]" : "hover:bg-[#141414]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <StatusDot variant={statusToDot(claim.status)} />
                        <span className="text-xs font-semibold text-white truncate">
                          {claim.merchant}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A1A1AA] mt-1 truncate">
                        {claim.memberName ?? "Employee"} •{" "}
                        {claim.memberDepartment ?? "General"}
                      </div>
                      <div className="text-[10px] text-[#A1A1AA] font-mono-num mt-0.5">
                        {claim.date} • {claim.categoryName}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-white font-mono-num">
                        {formatCurrency(claim.amount, currency)}
                      </div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#A1A1AA]">
                        <StatusDot
                          variant={
                            claim.policyCheck === "Flagged" ? "red" : "green"
                          }
                        />
                        {claim.policyCheck}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Review & Receipt Preview Pane */}
        <div className="lg:col-span-7 bg-[#0A0A0A] border border-[#262626] rounded-[6px] flex flex-col justify-between">
          {!selectedClaim ? (
            <div className="p-10 text-center text-xs text-[#A1A1AA] my-auto">
              Select an expense claim from the left queue to review receipt and policy checks.
            </div>
          ) : (
            <>
              <div className="p-5 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#262626]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-white">
                        {selectedClaim.merchant}
                      </h2>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#000000] border border-[#262626] rounded-[4px] text-[11px] text-white">
                        <StatusDot variant={statusToDot(selectedClaim.status)} />
                        {selectedClaim.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-1">
                      Submitted by{" "}
                      <span className="text-white">
                        {selectedClaim.memberName ?? "Team Member"}
                      </span>{" "}
                      ({selectedClaim.memberDepartment ?? "General"}) on{" "}
                      <span className="font-mono-num">{selectedClaim.date}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-semibold text-white font-mono-num">
                      {formatCurrency(selectedClaim.amount, currency)}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">
                      {selectedClaim.categoryName}
                    </div>
                  </div>
                </div>

                {/* Policy Check Badge */}
                <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {selectedClaim.policyCheck === "Flagged" ? (
                      <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                    )}
                    <div>
                      <div className="text-xs font-medium text-white flex items-center gap-2">
                        <span>Corporate Policy Check: {selectedClaim.policyCheck}</span>
                        <StatusDot
                          variant={
                            selectedClaim.policyCheck === "Flagged" ? "red" : "green"
                          }
                        />
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">
                        {selectedClaim.policyCheck === "Flagged"
                          ? "Exceeds category per-diem threshold or missing itemized receipt."
                          : "Matches receipt metadata, category cap, and corporate spend rules."}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Receipt Details Preview */}
                <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Receipt Preview
                    </span>
                    <span className="text-[10px] text-[#A1A1AA] font-mono-num">
                      {selectedClaim.id}
                    </span>
                  </div>
                  <div className="border border-dashed border-[#262626] rounded-[4px] p-4 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#A1A1AA]">Description</span>
                      <span className="text-white">
                        {selectedClaim.description || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#A1A1AA]">Vault URI</span>
                      <span className="text-white font-mono-num text-[11px]">
                        {selectedClaim.receiptUrl || "Missing Receipt"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Manager Notes */}
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                    Manager Review Notes
                  </label>
                  <textarea
                    rows={3}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Add approval or rejection justification..."
                    className="w-full p-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              {/* Action Bar */}
              <div className="p-4 border-t border-[#262626] bg-[#000000] flex items-center justify-between gap-3">
                <span className="text-[11px] text-[#A1A1AA]">
                  Real-time decision updates ledger & budgets
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDecision("Rejected")}
                    className="h-9 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <XIcon className="w-3.5 h-3.5 text-[#EF4444]" />
                    <span>Reject</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDecision("Approved")}
                    className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
