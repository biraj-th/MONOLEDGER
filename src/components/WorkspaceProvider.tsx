"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { Category, Client, User, Workspace, WorkspaceMember } from "@/lib/types";

interface WorkspaceContextValue {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  activeWorkspaceId: string;
  setActiveWorkspaceId: (id: string) => void;
  categories: Category[];
  clients: Client[];
  members: WorkspaceMember[];
  pendingApprovalsCount: number;
  user: User | null;
  setUser: (u: User | null) => void;
  authChecked: boolean;
  loading: boolean;
  refreshTrigger: number;
  triggerRefresh: () => void;
  reloadWorkspaces: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STORAGE_KEY = "monoledger_active_workspace_id";

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveIdState] = useState<string>("ws-personal");
  const [categories, setCategories] = useState<Category[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<number>(0);
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const reloadWorkspaces = useCallback(async () => {
    try {
      const res = await fetch("/api/workspaces", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { workspaces: Workspace[] };
      setWorkspaces(data.workspaces);

      const saved =
        typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (saved && data.workspaces.some((w) => w.id === saved)) {
        setActiveIdState(saved);
      } else if (data.workspaces.length > 0) {
        setActiveIdState((prev) =>
          data.workspaces.some((w) => w.id === prev)
            ? prev
            : data.workspaces[0].id
        );
      }
    } catch (e) {
      console.error("Failed to fetch workspaces:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadWorkspaces();
    void (async () => {
      try {
        const res = await fetch("/api/auth", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { user: User | null };
          setUser(data.user ?? null);
        }
      } catch {
        setUser(null);
      } finally {
        setAuthChecked(true);
      }
    })();
  }, [reloadWorkspaces]);

  const setActiveWorkspaceId = useCallback((id: string) => {
    setActiveIdState(id);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, id);
    }
  }, []);

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null;

  useEffect(() => {
    if (!activeWorkspaceId) return;
    let cancelled = false;
    async function loadMeta() {
      try {
        const [catRes, cliRes, memRes, expRes] = await Promise.all([
          fetch(`/api/categories?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
          fetch(`/api/clients?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
          fetch(`/api/team?workspaceId=${activeWorkspaceId}`, { cache: "no-store" }),
          fetch(`/api/expenses?workspaceId=${activeWorkspaceId}&status=Pending`, {
            cache: "no-store",
          }),
        ]);
        if (cancelled) return;
        if (catRes.ok) {
          const d = (await catRes.json()) as { categories: Category[] };
          setCategories(d.categories);
        }
        if (cliRes.ok) {
          const d = (await cliRes.json()) as { clients: Client[] };
          setClients(d.clients);
        }
        if (memRes.ok) {
          const d = (await memRes.json()) as { members: WorkspaceMember[] };
          setMembers(d.members);
        }
        if (expRes.ok) {
          const d = (await expRes.json()) as { expenses: unknown[] };
          setPendingApprovalsCount(d.expenses.length);
        }
      } catch (e) {
        console.error("Failed to load workspace metadata:", e);
      }
    }
    void loadMeta();
    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId, refreshTrigger]);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        activeWorkspaceId,
        setActiveWorkspaceId,
        categories,
        clients,
        members,
        pendingApprovalsCount,
        user,
        setUser,
        authChecked,
        loading,
        refreshTrigger,
        triggerRefresh,
        reloadWorkspaces,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
