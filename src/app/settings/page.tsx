"use client";

import React, { useEffect, useState } from "react";
import { Check, Database, HardDrive, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { StatusDot } from "@/components/StatusDot";
import { formatCurrency } from "@/lib/format";
import type { CurrencyCode } from "@/lib/types";

export default function SettingsPage() {
  const {
    activeWorkspace,
    categories,
    reloadWorkspaces,
    triggerRefresh,
  } = useWorkspace();

  const [wsName, setWsName] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [storageProvider, setStorageProvider] = useState("azure-blob");
  const [storageContainer, setStorageContainer] = useState("monoledger-receipts");
  const [savingWs, setSavingWs] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [newCatName, setNewCatName] = useState("");
  const [newCatLimit, setNewCatLimit] = useState("500");
  const [addingCat, setAddingCat] = useState(false);

  const [health, setHealth] = useState<{
    databaseDialect: string;
    azureBlobConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    if (!activeWorkspace) return;
    setWsName(activeWorkspace.name);
    setCurrency(activeWorkspace.currency);
    setStorageProvider(activeWorkspace.storageProvider);
    setStorageContainer(activeWorkspace.storageContainer);
  }, [activeWorkspace]);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        const d = (await res.json()) as {
          databaseDialect: string;
          azureBlobConfigured: boolean;
        };
        setHealth(d);
      }
    })();
  }, []);

  async function handleSaveWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSavingWs(true);
    setSavedBanner(false);
    setSaveError("");
    try {
      const res = await fetch("/api/workspaces", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeWorkspace.id,
          name: wsName.trim(),
          currency,
          storageProvider,
          storageContainer: storageContainer.trim(),
        }),
      });
      if (!res.ok) {
        const body: unknown = await res.json();
        const errorMessage =
          typeof body === "object" &&
          body !== null &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Failed to save workspace settings.";
        setSaveError(errorMessage);
        return;
      }
      await reloadWorkspaces();
      triggerRefresh();
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } catch {
      setSaveError(
        "Could not save settings. Check your connection and try again."
      );
    } finally {
      setSavingWs(false);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace || !newCatName.trim()) return;
    setAddingCat(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          name: newCatName.trim(),
          budgetLimit: Number(newCatLimit),
        }),
      });
      if (res.ok) {
        setNewCatName("");
        setNewCatLimit("500");
        triggerRefresh();
      }
    } finally {
      setAddingCat(false);
    }
  }

  async function handleDeleteCategory(id: string) {
    await fetch(`/api/categories?id=${id}`, { method: "DELETE" });
    triggerRefresh();
  }

  return (
    <AppShell
      title="Workspace Settings"
      subtitle="General configuration, base currency, custom categories & Azure Receipt Vault"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Workspace General + Azure Storage Config */}
        <div className="xl:col-span-7 space-y-6">
          <form
            onSubmit={handleSaveWorkspace}
            className="bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#262626] pb-3">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  General & Currency
                </h2>
                <p className="text-xs text-[#A1A1AA]">
                  Changing currency converts saved expenses, subscriptions,
                  budgets, and hourly rates at the latest published rate.
                </p>
              </div>
              {savedBanner && (
                <span className="inline-flex items-center gap-1.5 text-xs text-white font-medium">
                  <StatusDot variant="green" />
                  Saved
                </span>
              )}
            </div>
            {saveError && (
              <p role="alert" className="text-xs text-red-400">
                {saveError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Workspace Name
                </label>
                <input
                  type="text"
                  required
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Base Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
                >
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="NPR">NPR (Rs.) — Nepalese Rupee</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                </select>
                <a
                  href="https://www.exchangerate-api.com"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-[10px] text-[#A1A1AA] underline underline-offset-2"
                >
                  Rates by Exchange Rate API
                </a>
              </div>
            </div>

            {/* Receipt Vault Storage Configuration */}
            <div className="pt-3 border-t border-[#262626] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-white flex items-center gap-2">
                    <HardDrive className="w-3.5 h-3.5" />
                    Receipt Vault Storage (Azure Blob Ready)
                  </h3>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                    Configured via <code className="text-white">STORAGE_CONNECTION_STRING</code> environment variable
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#000000] border border-[#262626] rounded-[4px] text-[10px] text-[#A1A1AA]">
                  <StatusDot
                    variant={health?.azureBlobConfigured ? "green" : "yellow"}
                  />
                  {health?.azureBlobConfigured ? "Azure Connected" : "Local Vault"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                    Storage Provider
                  </label>
                  <select
                    value={storageProvider}
                    onChange={(e) => setStorageProvider(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white focus:outline-none focus:border-white"
                  >
                    <option value="azure-blob">Azure Blob Storage</option>
                    <option value="local-vault">Local Encrypted Vault</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                    Blob Container Name
                  </label>
                  <input
                    type="text"
                    value={storageContainer}
                    onChange={(e) => setStorageContainer(e.target.value)}
                    className="w-full h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#262626]">
              <div className="flex items-center gap-2 text-[11px] text-[#A1A1AA]">
                <Database className="w-3.5 h-3.5" />
                <span>
                  Database Engine:{" "}
                  <span className="text-white font-mono-num uppercase">
                    {health?.databaseDialect ?? "sqlite"}
                  </span>
                </span>
              </div>
              <button
                type="submit"
                disabled={savingWs}
                className="h-9 px-4 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savingWs ? "Saving..." : "Save Settings"}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Custom Category Manager */}
        <div className="xl:col-span-5 bg-[#0A0A0A] border border-[#262626] rounded-[6px] p-5 flex flex-col">
          <div className="border-b border-[#262626] pb-3 mb-4">
            <h2 className="text-sm font-semibold text-white">
              Custom Category Manager
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              Add or remove ledger categories for {activeWorkspace?.name}
            </p>
          </div>

          <form onSubmit={handleAddCategory} className="flex gap-2 mb-4">
            <input
              type="text"
              required
              placeholder="New category name"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="flex-1 h-9 px-3 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-white"
            />
            <input
              type="number"
              min="0"
              step="50"
              required
              placeholder="Cap"
              value={newCatLimit}
              onChange={(e) => setNewCatLimit(e.target.value)}
              className="w-24 h-9 px-2.5 bg-[#000000] border border-[#262626] rounded-[6px] text-xs text-white font-mono-num focus:outline-none focus:border-white"
            />
            <button
              type="submit"
              disabled={addingCat}
              className="h-9 px-3 bg-white text-black text-xs font-bold rounded-[6px] hover:bg-neutral-200 inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>

          <div className="divide-y divide-[#262626] border border-[#262626] rounded-[6px] bg-[#000000] flex-1 overflow-y-auto">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-[#141414] transition-colors"
              >
                <div>
                  <div className="font-medium text-white">{cat.name}</div>
                  <div className="text-[10px] text-[#A1A1AA] font-mono-num">
                    Cap: {formatCurrency(cat.budgetLimit, currency)} / mo
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteCategory(cat.id)}
                  className="p-1.5 text-[#A1A1AA] hover:text-[#EF4444] transition-colors"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
