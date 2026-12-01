"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Receipt,
  Repeat,
  Target,
  CheckSquare,
  Briefcase,
  Users,
  Settings,
  ChevronDown,
  Plus,
  LogOut,
  Menu,
  X,
  Building2,
  User as UserIcon,
  Layers,
} from "lucide-react";
import { useWorkspace } from "./WorkspaceProvider";
import { AddExpenseModal } from "./AddExpenseModal";
import type { WorkspaceMode } from "@/lib/types";

function ModeIcon({ mode }: { mode: WorkspaceMode }) {
  if (mode === "Organization") return <Building2 className="w-3.5 h-3.5 text-white" />;
  if (mode === "Professional") return <Briefcase className="w-3.5 h-3.5 text-white" />;
  return <UserIcon className="w-3.5 h-3.5 text-white" />;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  modes?: WorkspaceMode[];
  badge?: number;
}

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    workspaces,
    activeWorkspace,
    activeWorkspaceId,
    setActiveWorkspaceId,
    pendingApprovalsCount,
    user,
    setUser,
  } = useWorkspace();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);

  const mode: WorkspaceMode = activeWorkspace?.mode ?? "Personal";

  const navItems: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
    { href: "/expenses", label: "Expenses", icon: Receipt },
    { href: "/subscriptions", label: "Subscriptions", icon: Repeat },
    { href: "/budgets", label: "Budgets", icon: Target },
    {
      href: "/approvals",
      label: "Approvals",
      icon: CheckSquare,
      modes: ["Organization"],
      badge: pendingApprovalsCount,
    },
    {
      href: "/clients",
      label: "Clients & Tax",
      icon: Briefcase,
      modes: ["Professional"],
    },
    {
      href: "/team",
      label: "Team",
      icon: Users,
      modes: ["Organization"],
    },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.modes || item.modes.includes(mode)
  );

  async function handleSelectWorkspace(id: string) {
    setActiveWorkspaceId(id);
    setSwitcherOpen(false);
    const targetWs = workspaces.find((w) => w.id === id);
    if (!targetWs) return;
    // Redirect away from mode-specific routes when switching to an incompatible mode
    if (
      (pathname === "/approvals" || pathname === "/team") &&
      targetWs.mode !== "Organization"
    ) {
      router.push("/dashboard");
    } else if (pathname === "/clients" && targetWs.mode !== "Professional") {
      router.push("/dashboard");
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setUser(null);
    router.push("/login");
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#000000] select-none">
      {/* Brand Bar */}
      <div className="h-[56px] px-4 flex items-center justify-between border-b border-[#262626] shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="w-6 h-6 bg-white text-black rounded-[4px] flex items-center justify-center">
            <Layers className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
          <span className="text-xs font-bold tracking-[0.16em] text-white">
            MONOLEDGER
          </span>
        </Link>
        <button
          type="button"
          className="lg:hidden p-1 text-[#A1A1AA] hover:text-white"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Workspace Switcher Dropdown */}
      <div className="p-3 border-b border-[#262626] relative">
        <div className="text-[10px] uppercase tracking-wider text-[#A1A1AA] px-1 mb-1.5">
          Active Workspace
        </div>
        <button
          type="button"
          data-testid="workspace-switcher"
          onClick={() => setSwitcherOpen((o) => !o)}
          className="w-full flex items-center justify-between px-3 py-2 bg-[#0A0A0A] border border-[#262626] rounded-[6px] hover:bg-[#141414] transition-colors text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-6 h-6 rounded-[4px] bg-[#141414] border border-[#262626] flex items-center justify-center shrink-0">
              <ModeIcon mode={mode} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {activeWorkspace?.name ?? "Loading..."}
              </div>
              <div className="text-[10px] text-[#A1A1AA] flex items-center gap-1.5">
                <span>{mode}</span>
                <span>•</span>
                <span className="font-mono-num">
                  {activeWorkspace?.currency ?? "USD"}
                </span>
              </div>
            </div>
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#A1A1AA] transition-transform shrink-0 ${
              switcherOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {switcherOpen && (
          <div className="absolute left-3 right-3 top-[calc(100%-4px)] z-40 mt-1 bg-[#0A0A0A] border border-[#262626] rounded-[6px] overflow-hidden shadow-2xl">
            {workspaces.map((ws) => {
              const selected = ws.id === activeWorkspaceId;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => void handleSelectWorkspace(ws.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-left transition-colors border-b border-[#262626] last:border-b-0 ${
                    selected ? "bg-[#141414]" : "hover:bg-[#141414]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ModeIcon mode={ws.mode} />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        {ws.name}
                      </div>
                      <div className="text-[10px] text-[#A1A1AA]">
                        Mode: {ws.mode}
                      </div>
                    </div>
                  </div>
                  {selected && (
                    <span className="w-[6px] h-[6px] rounded-full bg-white shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-[#A1A1AA] px-2 pb-1">
          {mode} Ledger
        </div>
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between px-2.5 py-2 rounded-[6px] text-xs font-medium transition-colors ${
                active
                  ? "bg-[#141414] text-white border border-[#262626]"
                  : "text-[#A1A1AA] hover:text-white hover:bg-[#141414] border border-transparent"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[10px] font-mono-num bg-[#0A0A0A] border border-[#262626] rounded-[4px] text-white">
                  <span className="w-[6px] h-[6px] rounded-full bg-[#EAB308]" />
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom User & Auth Footer */}
      <div className="p-3 border-t border-[#262626] space-y-2">
        <div className="flex items-center justify-between px-2 py-1.5 bg-[#0A0A0A] border border-[#262626] rounded-[6px]">
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">
              {user?.name ?? "Elena Vance"}
            </div>
            <div className="text-[10px] text-[#A1A1AA] truncate">
              {user?.email ?? "elena@monoledger.io"}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            title="Sign out / Switch Account"
            className="p-1.5 rounded-[4px] text-[#A1A1AA] hover:text-white hover:bg-[#141414] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex items-center justify-between px-1 text-[10px] text-[#A1A1AA]">
          <Link href="/" className="hover:text-white transition-colors">
            Intro Website
          </Link>
          <span className="font-mono-num">Web App</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#000000] text-white flex">
      {/* Desktop Persistent Left Sidebar (240px) */}
      <aside className="hidden lg:block w-[240px] shrink-0 border-r border-[#262626] bg-[#000000] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[240px] h-full border-r border-[#262626] bg-[#000000]">
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-black/80"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#000000]">
        {/* Persistent Top Header (56px high) */}
        <header className="h-[56px] shrink-0 border-b border-[#262626] bg-[#000000]/95 backdrop-blur-sm sticky top-0 z-30 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="w-full max-w-[1440px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 bg-[#0A0A0A] border border-[#262626] rounded-[6px] text-white hover:bg-[#141414]"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-semibold text-white tracking-tight truncate">
                    {title}
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-medium text-[#A1A1AA] bg-[#0A0A0A] border border-[#262626] rounded-[4px]">
                    <span className="w-[6px] h-[6px] rounded-full bg-[#22C55E]" />
                    {activeWorkspace?.mode ?? "Personal"}
                  </span>
                </div>
                {subtitle && (
                  <p className="text-[11px] text-[#A1A1AA] truncate hidden sm:block">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {actions}
              <button
                type="button"
                onClick={() => setAddExpenseOpen(true)}
                className="h-8 px-3 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 transition-colors inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Expense</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <AddExpenseModal
        open={addExpenseOpen}
        onClose={() => setAddExpenseOpen(false)}
      />
    </div>
  );
}
