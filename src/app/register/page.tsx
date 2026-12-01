"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Layers,
  ArrowRight,
  ArrowLeft,
  Building2,
  Briefcase,
  User,
} from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import type { WorkspaceMode } from "@/lib/types";

const MODE_OPTIONS: {
  mode: WorkspaceMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    mode: "Personal",
    label: "Personal",
    desc: "Individual wallet",
    icon: User,
  },
  {
    mode: "Professional",
    label: "Freelance",
    desc: "Clients & tax",
    icon: Briefcase,
  },
  {
    mode: "Organization",
    label: "Organization",
    desc: "Teams & approvals",
    icon: Building2,
  },
];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";

  const { setActiveWorkspaceId, setUser, reloadWorkspaces } = useWorkspace();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [mode, setMode] = useState<WorkspaceMode>("Professional");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const authRes = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          name,
          email,
          password,
          workspaceMode: mode,
        }),
      });
      const authData = (await authRes.json()) as {
        error?: string;
        user?: { id: string; name: string; email: string };
        recommendedWorkspaceId?: string;
      };
      if (!authRes.ok) {
        setError(authData.error ?? "Registration failed");
        return;
      }

      if (authData.user) {
        setUser({ ...authData.user, createdAt: "" });
      }

      if (workspaceName.trim()) {
        const wsRes = await fetch("/api/workspaces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: workspaceName.trim(),
            mode,
            currency: "USD",
          }),
        });
        if (wsRes.ok) {
          const wsData = (await wsRes.json()) as {
            workspace: { id: string };
          };
          await reloadWorkspaces();
          setActiveWorkspaceId(wsData.workspace.id);
        }
      } else if (authData.recommendedWorkspaceId) {
        setActiveWorkspaceId(authData.recommendedWorkspaceId);
      }

      router.push(nextPath.startsWith("/") ? nextPath : "/dashboard");
    } catch {
      setError("Network error during registration");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[440px]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to MONOLEDGER Introduction</span>
        </Link>

        <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-white text-black rounded-[4px] flex items-center justify-center">
                <Layers className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="text-xs font-bold tracking-[0.18em] text-white">
                MONOLEDGER
              </span>
            </div>
            <span className="text-[11px] text-[#A1A1AA]">Web Register</span>
          </div>

          <h1 className="text-lg font-semibold text-white tracking-tight">
            Create your MONOLEDGER account
          </h1>
          <p className="text-xs text-[#A1A1AA] mt-1 mb-5">
            Register once to unlock the MONOLEDGER web workspace in your browser.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="px-3 py-2 text-xs text-[#EF4444] bg-[#000000] border border-[#262626] rounded-[6px]">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-2">
                Workspace Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = mode === opt.mode;
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      onClick={() => setMode(opt.mode)}
                      className={`p-2.5 rounded-[6px] border text-left transition-colors ${
                        selected
                          ? "bg-[#141414] border-white text-white"
                          : "bg-[#000000] border-[#262626] text-[#A1A1AA] hover:bg-[#141414] hover:text-white"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 mb-1.5" />
                      <div className="text-xs font-medium">{opt.label}</div>
                      <div className="text-[10px] text-[#A1A1AA] truncate">
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Alex Mercer"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white placeholder-[#52525B] focus:outline-none focus:border-white"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Workspace Name
                </label>
                <input
                  type="text"
                  placeholder="Optional custom name"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white placeholder-[#52525B] focus:outline-none focus:border-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="alex@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white placeholder-[#52525B] focus:outline-none focus:border-white"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-sm text-white placeholder-[#52525B] focus:outline-none focus:border-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{loading ? "Creating Account..." : "Register & Enter App"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#262626] flex items-center justify-between text-xs text-[#A1A1AA]">
            <span>Already registered?</span>
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="text-white hover:underline font-medium"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center text-xs text-[#A1A1AA]">
          Loading registration portal...
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
