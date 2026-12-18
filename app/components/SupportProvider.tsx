"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AUTH_STORAGE_KEY, type AuthSession } from "@/lib/api";

export type OperationTool =
  | "status"
  | "doors"
  | "door-status"
  | "payment"
  | "wash"
  | "lookup"
  | "auth";

export interface OperationLogEntry {
  id: string;
  timestamp: string;
  tool: OperationTool;
  title: string;
  targetId: string;
  status: "success" | "error";
  summary: string;
}

interface RecentIds {
  transactions: string[];
  lockers: string[];
  doors: string[];
}

interface SupportContextValue {
  auth: AuthSession | null;
  authHydrated: boolean;
  setAuthSession: (session: AuthSession) => void;
  logout: () => void;
  logs: OperationLogEntry[];
  recentIds: RecentIds;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  activityOpen: boolean;
  setActivityOpen: (open: boolean) => void;
  recordOperation: (
    entry: Omit<OperationLogEntry, "id" | "timestamp"> & {
      transactionId?: string;
      lockerId?: string;
      doorId?: string;
    }
  ) => void;
  rememberIds: (ids: {
    transactionId?: string;
    lockerId?: string;
    doorId?: string;
  }) => void;
  clearLogs: () => void;
}

const STORAGE_LOGS_KEY = "qube_support_logs_v1";
const STORAGE_IDS_KEY = "qube_support_recent_ids_v1";
const MAX_LOGS = 40;
const MAX_RECENT = 6;

const SupportContext = createContext<SupportContextValue | null>(null);

function pushUnique(list: string[], value?: string): string[] {
  const trimmed = value?.trim();
  if (!trimmed) return list;
  return [trimmed, ...list.filter((item) => item !== trimmed)].slice(0, MAX_RECENT);
}

export function SupportProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [logs, setLogs] = useState<OperationLogEntry[]>([]);
  const [recentIds, setRecentIds] = useState<RecentIds>({
    transactions: [],
    lockers: [],
    doors: [],
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on client
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedAuth = localStorage.getItem(AUTH_STORAGE_KEY);
        if (savedAuth) {
          const parsed = JSON.parse(savedAuth) as AuthSession;
          if (parsed && typeof parsed.email === "string") {
            setAuth(parsed);
          }
        }
        const savedLogs = localStorage.getItem(STORAGE_LOGS_KEY);
        if (savedLogs) {
          const parsed = JSON.parse(savedLogs);
          if (Array.isArray(parsed)) setLogs(parsed);
        }
        const savedIds = localStorage.getItem(STORAGE_IDS_KEY);
        if (savedIds) {
          const parsed = JSON.parse(savedIds);
          if (parsed && typeof parsed === "object") {
            setRecentIds({
              transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
              lockers: Array.isArray(parsed.lockers) ? parsed.lockers : [],
              doors: Array.isArray(parsed.doors) ? parsed.doors : [],
            });
          }
        }
      } catch {
        // Ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Persist logs & recent IDs
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(logs));
    } catch {
      // Ignore storage errors
    }
  }, [logs, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_IDS_KEY, JSON.stringify(recentIds));
    } catch {
      // Ignore storage errors
    }
  }, [recentIds, hydrated]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
        setActivityOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const rememberIds = useCallback(
    (ids: { transactionId?: string; lockerId?: string; doorId?: string }) => {
      setRecentIds((prev) => ({
        transactions: pushUnique(prev.transactions, ids.transactionId),
        lockers: pushUnique(prev.lockers, ids.lockerId),
        doors: pushUnique(prev.doors, ids.doorId),
      }));
    },
    []
  );

  const recordOperation = useCallback(
    (
      entry: Omit<OperationLogEntry, "id" | "timestamp"> & {
        transactionId?: string;
        lockerId?: string;
        doorId?: string;
      }
    ) => {
      const newEntry: OperationLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        tool: entry.tool,
        title: entry.title,
        targetId: entry.targetId,
        status: entry.status,
        summary: entry.summary,
      };
      setLogs((prev) => [newEntry, ...prev].slice(0, MAX_LOGS));
      rememberIds({
        transactionId: entry.transactionId,
        lockerId: entry.lockerId,
        doorId: entry.doorId,
      });
    },
    [rememberIds]
  );

  const setAuthSession = useCallback((session: AuthSession) => {
    setAuth(session);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const logout = useCallback(() => {
    setAuth(null);
    setCommandOpen(false);
    setActivityOpen(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const value = useMemo(
    () => ({
      auth,
      authHydrated: hydrated,
      setAuthSession,
      logout,
      logs,
      recentIds,
      commandOpen,
      setCommandOpen,
      activityOpen,
      setActivityOpen,
      recordOperation,
      rememberIds,
      clearLogs,
    }),
    [
      auth,
      hydrated,
      setAuthSession,
      logout,
      logs,
      recentIds,
      commandOpen,
      activityOpen,
      recordOperation,
      rememberIds,
      clearLogs,
    ]
  );

  return <SupportContext.Provider value={value}>{children}</SupportContext.Provider>;
}

export function useSupport() {
  const ctx = useContext(SupportContext);
  if (!ctx) {
    throw new Error("useSupport must be used inside SupportProvider");
  }
  return ctx;
}
