"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Layers,
  User,
  Briefcase,
  Building2,
  Receipt,
  Repeat,
  Target,
  CheckSquare,
  FileSpreadsheet,
  Database,
  Lock,
  Globe,
} from "lucide-react";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot } from "@/components/StatusDot";

export default function IntroductionPage() {
  const router = useRouter();
  const { user, authChecked, setUser } = useWorkspace();

  const isAuthenticated = Boolean(user);

  function handleLetsStart() {
    if (isAuthenticated) {
      router.push("/dashboard");
    } else {
      router.push("/login?next=/dashboard");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setUser(null);
  }

  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col">
      {/* Top Web Navigation Bar */}
      <header className="h-[56px] sticky top-0 z-40 border-b border-[#262626] bg-[#000000]/95 backdrop-blur-sm">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-6 h-6 bg-white text-black rounded-[4px] flex items-center justify-center">
                <Layers className="w-3.5 h-3.5 stroke-[2.5]" />
              </div>
              <span className="text-xs font-bold tracking-[0.18em] text-white">
                MONOLEDGER
              </span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono-num text-[#A1A1AA] bg-[#0A0A0A] border border-[#262626] rounded-[4px]">
              <Globe className="w-3 h-3 text-white" />
              WEB APPLICATION
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs text-[#A1A1AA]">
            <a href="#overview" className="hover:text-white transition-colors">
              Overview
            </a>
            <a href="#modes" className="hover:text-white transition-colors">
              Workspace Modes
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Capabilities
            </a>
            <a href="#architecture" className="hover:text-white transition-colors">
              Architecture
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {authChecked && isAuthenticated ? (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-[#A1A1AA] bg-[#0A0A0A] border border-[#262626] rounded-[6px]">
                  <StatusDot variant="green" />
                  <span className="text-white font-medium">{user?.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] transition-colors"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login?next=/dashboard"
                  className="h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] transition-colors inline-flex items-center"
                >
                  Sign In
                </Link>
                <Link
                  href="/register?next=/dashboard"
                  className="hidden sm:inline-flex h-8 px-3 bg-[#0A0A0A] border border-[#262626] text-white text-xs font-medium rounded-[6px] hover:bg-[#141414] transition-colors items-center"
                >
                  Register
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={handleLetsStart}
              className="h-8 px-3.5 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 transition-colors inline-flex items-center gap-1.5"
            >
              <span>Let&apos;s Start</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Introduction Section */}
        <section
          id="overview"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-16 pb-14 lg:pt-24 lg:pb-20 border-b border-[#262626]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#0A0A0A] border border-[#262626] rounded-[6px] text-[11px] text-[#A1A1AA]">
                <StatusDot variant="green" />
                <span>Pure Monochrome OLED Web Platform</span>
                <span className="text-[#52525B]">•</span>
                <span className="font-mono-num text-white">v2.0</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.1]">
                The monochrome web ledger for expenses, subscriptions, and team spend.
              </h1>

              <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
                MONOLEDGER is a full-stack browser-based financial web application built
                for <span className="text-white">Personal budgets</span>,{" "}
                <span className="text-white">Freelance &amp; Studio billing</span>, and{" "}
                <span className="text-white">Organization approval workflows</span>. Track
                every transaction, monitor recurring SaaS renewals on a calendar grid,
                enforce category limits, and review employee expense claims—all from one
                high-contrast OLED interface.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleLetsStart}
                  className="h-10 px-5 bg-white text-black text-sm font-bold rounded-[6px] hover:bg-neutral-200 transition-colors inline-flex items-center gap-2"
                >
                  <span>Let&apos;s Start</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {!isAuthenticated && (
                  <>
                    <Link
                      href="/register?next=/dashboard"
                      className="h-10 px-4 bg-[#0A0A0A] border border-[#262626] text-white text-sm font-medium rounded-[6px] hover:bg-[#141414] transition-colors inline-flex items-center"
                    >
                      Create Account
                    </Link>
                    <Link
                      href="/login?next=/dashboard"
                      className="h-10 px-4 bg-[#0A0A0A] border border-[#262626] text-[#A1A1AA] hover:text-white text-sm font-medium rounded-[6px] hover:bg-[#141414] transition-colors inline-flex items-center"
                    >
                      Sign In
                    </Link>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-[#A1A1AA] pt-1">
                <Lock className="w-3.5 h-3.5 text-white shrink-0" />
                <span>
                  {isAuthenticated
                    ? `Signed in as ${user?.email}. Click Let's Start to open your workspace.`
                    : "Authentication required: clicking Let's Start directs you to Sign In or Register before entering the main web dashboard."}
                </span>
              </div>
            </div>

            {/* Right Web App Live Telemetry Preview Card */}
            <div className="lg:col-span-5">
              <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#262626]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-white" />
                    <span className="text-xs font-semibold text-white tracking-wide">
                      LIVE WEB WORKSPACE PREVIEW
                    </span>
                  </div>
                  <span className="text-[11px] font-mono-num text-[#A1A1AA]">
                    USD • TABULAR
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-3">
                    <div className="text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                      Monthly Spend
                    </div>
                    <div className="text-lg font-semibold text-white font-mono-num mt-1">
                      $12,200.00
                    </div>
                    <div className="text-[10px] text-[#A1A1AA] mt-1 flex items-center gap-1.5">
                      <StatusDot variant="green" />
                      <span>Within budget</span>
                    </div>
                  </div>
                  <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-3">
                    <div className="text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                      Pending Approvals
                    </div>
                    <div className="text-lg font-semibold text-white font-mono-num mt-1">
                      4 Claims
                    </div>
                    <div className="text-[10px] text-[#A1A1AA] mt-1 flex items-center gap-1.5">
                      <StatusDot variant="yellow" />
                      <span>$3,542.50 queued</span>
                    </div>
                  </div>
                </div>

                {/* Minimal SVG Trend Preview */}
                <div className="bg-[#000000] border border-[#262626] rounded-[6px] p-3">
                  <div className="flex items-center justify-between text-[10px] text-[#A1A1AA] mb-2">
                    <span>6-MONTH BURN CURVE</span>
                    <span className="font-mono-num text-white">PURE #FFFFFF</span>
                  </div>
                  <svg viewBox="0 0 320 74" className="w-full h-[74px]">
                    <defs>
                      <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="18" x2="320" y2="18" stroke="#1A1A1A" strokeWidth="1" />
                    <line x1="0" y1="44" x2="320" y2="44" stroke="#1A1A1A" strokeWidth="1" />
                    <path
                      d="M 8 56 L 70 46 L 132 50 L 194 30 L 256 36 L 312 14 L 312 72 L 8 72 Z"
                      fill="url(#heroGrad)"
                    />
                    <path
                      d="M 8 56 L 70 46 L 132 50 L 194 30 L 256 36 L 312 14"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.75"
                    />
                  </svg>
                </div>

                <div className="divide-y divide-[#262626] border border-[#262626] rounded-[6px] bg-[#000000] text-xs">
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="flex items-center gap-2 text-white">
                      <StatusDot variant="green" />
                      AWS Production EKS
                    </span>
                    <span className="font-mono-num text-white">$5,420.00</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="flex items-center gap-2 text-white">
                      <StatusDot variant="yellow" />
                      Fairmont Austin (Flagged)
                    </span>
                    <span className="font-mono-num text-white">$1,290.00</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="flex items-center gap-2 text-white">
                      <StatusDot variant="red" />
                      Vendor Dinner (Rejected)
                    </span>
                    <span className="font-mono-num text-[#A1A1AA]">$615.00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3 Workspace Modes Section */}
        <section
          id="modes"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14 border-b border-[#262626]"
        >
          <div className="mb-8">
            <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              Multi-Workspace Web Architecture
            </div>
            <h2 className="text-2xl font-semibold text-white tracking-tight mt-1">
              One web application. Three tailored operating modes.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 hover:bg-[#141414] transition-colors">
              <div className="w-8 h-8 rounded-[6px] bg-[#000000] border border-[#262626] flex items-center justify-center mb-4">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="text-xs font-mono-num text-[#A1A1AA]">MODE 01</div>
              <h3 className="text-base font-semibold text-white mt-1">
                Personal Wallet
              </h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed mt-2">
                Monitor household bills, monthly dining limits, recurring memberships,
                and upcoming 7-day renewals with zero visual clutter.
              </p>
            </div>

            <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 hover:bg-[#141414] transition-colors">
              <div className="w-8 h-8 rounded-[6px] bg-[#000000] border border-[#262626] flex items-center justify-center mb-4">
                <Briefcase className="w-4 h-4 text-white" />
              </div>
              <div className="text-xs font-mono-num text-[#A1A1AA]">MODE 02</div>
              <h3 className="text-base font-semibold text-white mt-1">
                Freelance Studio
              </h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed mt-2">
                Assign expenses to clients &amp; projects, separate billable vs.
                non-billable overhead, and generate Schedule C tax summaries.
              </p>
            </div>

            <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 hover:bg-[#141414] transition-colors">
              <div className="w-8 h-8 rounded-[6px] bg-[#000000] border border-[#262626] flex items-center justify-center mb-4">
                <Building2 className="w-4 h-4 text-white" />
              </div>
              <div className="text-xs font-mono-num text-[#A1A1AA]">MODE 03</div>
              <h3 className="text-base font-semibold text-white mt-1">
                Acme Corp (Organization)
              </h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed mt-2">
                Manage RBAC team roles, department tags, automated policy checks, and
                a real-time split-pane manager Approvals queue.
              </p>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section
          id="features"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14 border-b border-[#262626]"
        >
          <div className="mb-8">
            <div className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
              Full-Stack Capabilities
            </div>
            <h2 className="text-2xl font-semibold text-white tracking-tight mt-1">
              Everything inside the browser workspace
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Receipt,
                title: "Searchable Ledger & CSV Export",
                desc: "Filter by category, date range, approval status, and tax deductibility. Click any row to open the 420px detail & receipt drawer.",
              },
              {
                icon: Repeat,
                title: "Subscription Calendar Grid",
                desc: "Switch between List View and Monthly Calendar Grid View, track annualized vs. monthly spend, and toggle subscriptions active or paused.",
              },
              {
                icon: Target,
                title: "Category Budgets & Alerts",
                desc: "Enforce monthly caps per category with real-time spent vs. remaining progress bars and instant over-budget warning badges.",
              },
              {
                icon: CheckSquare,
                title: "Split-Pane Manager Approvals",
                desc: "Review employee expense claims side-by-side with policy checks and receipt previews, then approve or reject in real time.",
              },
              {
                icon: FileSpreadsheet,
                title: "Client Billing & Tax Reports",
                desc: "Link expenses directly to clients and export clean Schedule C deductible summaries in one click.",
              },
              {
                icon: Database,
                title: "Azure PostgreSQL & Blob Ready",
                desc: "Clean REST API backed by a relational schema with DATABASE_URL & STORAGE_CONNECTION_STRING support for Microsoft Azure.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 hover:bg-[#141414] transition-colors"
                >
                  <Icon className="w-4 h-4 text-white mb-3" />
                  <h3 className="text-sm font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed mt-1.5">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA Section */}
        <section
          id="architecture"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center"
        >
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-8 sm:p-12 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#000000] border border-[#262626] rounded-[4px] text-[11px] text-[#A1A1AA] mb-4">
              <StatusDot variant="green" />
              Ready in your browser • Pre-seeded sample workspaces
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Start managing your monochrome ledger now.
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA] mt-2.5 max-w-xl mx-auto">
              Sign in with your account or register in seconds to access the main
              MONOLEDGER web dashboard across Personal, Professional, and Organization modes.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleLetsStart}
                className="h-10 px-6 bg-white text-black text-sm font-bold rounded-[6px] hover:bg-neutral-200 transition-colors inline-flex items-center gap-2"
              >
                <span>Let&apos;s Start</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {!isAuthenticated && (
                <Link
                  href="/register?next=/dashboard"
                  className="h-10 px-5 bg-[#000000] border border-[#262626] text-white text-sm font-medium rounded-[6px] hover:bg-[#141414] transition-colors inline-flex items-center"
                >
                  Register Account
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#262626] bg-[#000000] py-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A1A1AA]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white tracking-wider">
              MONOLEDGER
            </span>
            <span>•</span>
            <span>Pure Monochrome OLED Web Application</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-white transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
