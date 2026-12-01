"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, UserPlus, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot } from "@/components/StatusDot";
import type { MemberRole, WorkspaceMember } from "@/lib/types";

export default function TeamPage() {
  const {
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    refreshTrigger,
    triggerRefresh,
  } = useWorkspace();
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("Member");
  const [department, setDepartment] = useState("Engineering");
  const [saving, setSaving] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/team?workspaceId=${activeWorkspaceId}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = (await res.json()) as { members: WorkspaceMember[] };
        setMembers(d.members);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspaceId]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers, refreshTrigger]);

  async function handleRoleChange(memberId: string, nextRole: MemberRole) {
    await fetch("/api/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId, role: nextRole }),
    });
    triggerRefresh();
    await loadMembers();
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspaceId || !name.trim() || !email.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          name: name.trim(),
          email: email.trim(),
          role,
          department,
        }),
      });
      if (res.ok) {
        setName("");
        setEmail("");
        setInviteOpen(false);
        triggerRefresh();
        await loadMembers();
      }
    } finally {
      setSaving(false);
    }
  }

  if (activeWorkspace && activeWorkspace.mode !== "Organization") {
    return (
      <AppShell title="Team & RBAC" subtitle="Organization mode feature">
        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-8 text-center max-w-md mx-auto mt-10">
          <Building2 className="w-8 h-8 text-[#A1A1AA] mx-auto mb-3" />
          <h2 className="text-sm font-semibold text-white">
            Organization Workspace Required
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1.5 mb-4">
            Team directory, RBAC role management, and department controls are available in Organization workspaces like Acme Corp.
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

  return (
    <AppShell
      title="Team & Access Control"
      subtitle={`${members.length} members across Engineering, Marketing & Operations`}
      actions={
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Invite Member</span>
        </button>
      }
    >
      <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#262626] text-[10px] uppercase tracking-wider text-[#A1A1AA] bg-[#000000]">
                <th className="py-3 px-4 font-medium">Member</th>
                <th className="py-3 px-4 font-medium">Department</th>
                <th className="py-3 px-4 font-medium">RBAC Role</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262626]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#A1A1AA]">
                    Loading team directory...
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr
                    key={m.id}
                    className="hover:bg-[#141414] transition-colors text-xs"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{m.name}</div>
                      <div className="text-[11px] text-[#A1A1AA] font-mono-num">
                        {m.email}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 text-[11px] bg-[#000000] border border-[#262626] rounded-[4px] text-white">
                        {m.department}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={m.role}
                        onChange={(e) =>
                          void handleRoleChange(m.id, e.target.value as MemberRole)
                        }
                        aria-label={`Role for ${m.name}`}
                        className="h-8 px-2.5 bg-[#000000] border border-[#262626] rounded-[4px] text-xs text-white focus:outline-none focus:border-white"
                      >
                        <option value="Admin">Admin</option>
                        <option value="Manager">Manager</option>
                        <option value="Member">Member</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 text-white">
                        <StatusDot
                          variant={m.status === "Active" ? "green" : "yellow"}
                        />
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-[#A1A1AA] font-mono-num">
                      {m.createdAt.slice(0, 10)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Member Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#262626]">
              <h2 className="text-sm font-semibold text-white">
                Invite Team Member
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Jordan Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="jordan@acmecorp.io"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    RBAC Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as MemberRole)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Member">Member</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="h-9 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-xs rounded-[6px] hover:bg-[#141414]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 disabled:opacity-50"
                >
                  {saving ? "Sending..." : "Send Invite"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
