"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getDoors, type Door } from "@/lib/api";
import { useSupport } from "./SupportProvider";
import {
  CopyButton,
  ErrorBanner,
  LockerBaySummary,
  RecentIdChips,
  StatusBadge,
} from "./ui";

const TOOLS = [
  {
    href: "/support/status",
    title: "Transaction Status Change",
    description:
      "Update a transaction directly to READY_FOR_PICKUP or COMPLETED with automatic history logging.",
    endpoint: "PATCH /support/transactions/:id/status",
    accent: "bg-sky-50 text-sky-600 border-sky-200/80",
    hoverBorder: "hover:border-sky-300",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
        <path d="M16 16h5v5" />
      </svg>
    ),
  },
  {
    href: "/support/doors",
    title: "Door Assignment",
    description:
      "Assign one or more available locker doors to a transaction. Scoped strictly to the target locker.",
    endpoint: "PATCH /support/transactions/:id/doors",
    accent: "bg-emerald-50 text-emerald-600 border-emerald-200/80",
    hoverBorder: "hover:border-emerald-300",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 4h3a2 2 0 0 1 2 2v14" />
        <path d="M2 20h3" />
        <path d="M13 20h9" />
        <path d="M10 12v.01" />
        <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
      </svg>
    ),
  },
  {
    href: "/support/door-status",
    title: "Door Status Change",
    description:
      "Force-set a door to available, occupied, or penciled. Setting available clears lock/transaction fields.",
    endpoint: "PATCH /support/doors/status",
    accent: "bg-amber-50 text-amber-600 border-amber-200/80",
    hoverBorder: "hover:border-amber-300",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14" />
        <path d="M2 20h20" />
        <path d="M14 12v.01" />
      </svg>
    ),
  },
  {
    href: "/support/payment",
    title: "Add Payment / Reference",
    description:
      "Attach a paymentId or referenceNumber (narwhalId) plus optional channel, amount, and status.",
    endpoint: "PATCH /support/transactions/:id/payment",
    accent: "bg-violet-50 text-violet-600 border-violet-200/80",
    hoverBorder: "hover:border-violet-300",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <line x1="2" x2="22" y1="10" y2="10" />
      </svg>
    ),
  },
  {
    href: "/support/wash",
    title: "Wash Support",
    description:
      "Update wash merchantName, location, load, price, totalPrice, extraCharge, and totalAmount.",
    endpoint: "PATCH /transactions/:id/wash",
    accent: "bg-cyan-50 text-cyan-600 border-cyan-200/80",
    hoverBorder: "hover:border-cyan-300",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <circle cx="12" cy="14" r="3" />
      </svg>
    ),
  },
];

const ENDPOINTS = [
  {
    method: "GET",
    badge: "bg-sky-50 text-sky-700 border-sky-200/80",
    path: "/support/lockers/:id/doors",
    purpose: "List all doors for a locker",
  },
  {
    method: "PATCH",
    badge: "bg-amber-50 text-amber-700 border-amber-200/80",
    path: "/support/transactions/:id/status",
    purpose: "Update transaction status",
  },
  {
    method: "PATCH",
    badge: "bg-amber-50 text-amber-700 border-amber-200/80",
    path: "/support/transactions/:id/doors",
    purpose: "Assign doors to a transaction",
  },
  {
    method: "PATCH",
    badge: "bg-amber-50 text-amber-700 border-amber-200/80",
    path: "/support/transactions/:id/payment",
    purpose: "Attach paymentId / referenceNumber",
  },
  {
    method: "PATCH",
    badge: "bg-amber-50 text-amber-700 border-amber-200/80",
    path: "/support/doors/status",
    purpose: "Update door status (available, occupied, penciled)",
  },
  {
    method: "PATCH",
    badge: "bg-amber-50 text-amber-700 border-amber-200/80",
    path: "/transactions/:id/wash",
    purpose: "Update wash merchant, load, and order pricing",
  },
];

export default function CommandCenterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { logs, recentIds, setCommandOpen, setActivityOpen, recordOperation } =
    useSupport();

  const [quickId, setQuickId] = useState("");
  const [lockerId, setLockerId] = useState(() => searchParams.get("lockerId") ?? "");
  const [doors, setDoors] = useState<Door[] | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);

  async function inspectLocker(targetLockerId: string) {
    const trimmed = targetLockerId.trim();
    if (!trimmed) return;
    setInspectLoading(true);
    setInspectError(null);
    try {
      const fetched = await getDoors(trimmed);
      setDoors(fetched);
      recordOperation({
        tool: "lookup",
        title: "Inspected Locker Bay",
        targetId: trimmed,
        status: "success",
        summary: `Loaded ${fetched.length} door${fetched.length === 1 ? "" : "s"} for ${trimmed}`,
        lockerId: trimmed,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load locker doors";
      setInspectError(msg);
      recordOperation({
        tool: "lookup",
        title: "Locker Lookup Failed",
        targetId: trimmed,
        status: "error",
        summary: msg,
      });
    } finally {
      setInspectLoading(false);
    }
  }

  useEffect(() => {
    const paramLocker = searchParams.get("lockerId");
    if (!paramLocker) return;
    const timer = setTimeout(() => {
      setLockerId(paramLocker);
      void inspectLocker(paramLocker);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const successCount = logs.filter((l) => l.status === "success").length;
  const errorCount = logs.filter((l) => l.status === "error").length;

  return (
    <div className="flex flex-col gap-7">
      {/* Hero Command Header */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
              Production Support Command Center
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Qube SmartLocker Operations
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              Diagnose locker bays, resolve stuck transactions, assign doors, and attach
              payment references from one unified console.
            </p>
          </div>

          {/* Quick-Jump Bar */}
          <div className="w-full lg:max-w-md flex flex-col gap-2">
            <label htmlFor="quickJump" className="text-xs font-medium text-slate-500">
              Quick-launch with Transaction or Locker ID
            </label>
            <div className="flex items-center gap-2">
              <input
                id="quickJump"
                type="text"
                value={quickId}
                onChange={(e) => setQuickId(e.target.value)}
                placeholder="Paste tx _id, QUBE-xxxx, or lockerId…"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                ⌘K
              </button>
            </div>
            {quickId.trim() && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/support/status?txId=${encodeURIComponent(quickId.trim())}`)
                  }
                  className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-100 cursor-pointer"
                >
                  → Status Change
                </button>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/support/doors?txId=${encodeURIComponent(quickId.trim())}`)
                  }
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                >
                  → Assign Doors
                </button>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/support/payment?txId=${encodeURIComponent(quickId.trim())}`)
                  }
                  className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 hover:bg-violet-100 cursor-pointer"
                >
                  → Payment Ref
                </button>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/support/wash?txId=${encodeURIComponent(quickId.trim())}`)
                  }
                  className="rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-medium text-cyan-700 hover:bg-cyan-100 cursor-pointer"
                >
                  → Wash Support
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLockerId(quickId.trim());
                    void inspectLocker(quickId.trim());
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  → Inspect Locker
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Telemetry KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <p className="text-xs font-medium text-slate-400">Session Operations</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {logs.length}
            </span>
            {logs.length > 0 && (
              <span className="text-[11px] font-medium text-emerald-600">
                {successCount} ok{errorCount > 0 ? ` · ${errorCount} err` : ""}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <p className="text-xs font-medium text-slate-400">Recent Transactions</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {recentIds.transactions.length}
            </span>
            {recentIds.transactions[0] && (
              <Link
                href={`/support/status?txId=${encodeURIComponent(recentIds.transactions[0])}`}
                className="font-mono text-[11px] text-sky-600 hover:underline truncate max-w-[120px]"
              >
                {recentIds.transactions[0]}
              </Link>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <p className="text-xs font-medium text-slate-400">Recent Lockers</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {recentIds.lockers.length}
            </span>
            {recentIds.lockers[0] && (
              <button
                type="button"
                onClick={() => {
                  setLockerId(recentIds.lockers[0]);
                  void inspectLocker(recentIds.lockers[0]);
                }}
                className="font-mono text-[11px] text-emerald-600 hover:underline truncate max-w-[120px] cursor-pointer"
              >
                {recentIds.lockers[0]}
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <p className="text-xs font-medium text-slate-400">Active Endpoints</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {ENDPOINTS.length}
            </span>
            <span className="text-[11px] font-medium text-slate-500">Support API</span>
          </div>
        </div>
      </section>

      {/* Bento Operations Grid */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Support Workflows</h2>
          <span className="text-xs text-slate-400">Select an operation to begin</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className={`group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-all hover:shadow-[0_8px_24px_rgba(15,23,42,0.05)] ${tool.hoverBorder}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${tool.accent}`}
                >
                  {tool.icon}
                </div>
                <code className="rounded-md border border-slate-100 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-500">
                  {tool.endpoint}
                </code>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-sky-700 transition-colors">
                    {tool.title}
                  </h3>
                  <span className="text-xs font-medium text-slate-400 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all">
                    Open →
                  </span>
                </div>
                <p className="text-sm text-slate-500 leading-relaxed">
                  {tool.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Live Locker Bay Inspector */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Live Locker Bay Inspector
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect door statuses, sizes, and active transaction bindings for any locker.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void inspectLocker(lockerId);
            }}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <input
              type="text"
              value={lockerId}
              onChange={(e) => setLockerId(e.target.value)}
              placeholder="e.g. locker_stamford_01"
              className="flex-1 sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
            />
            <button
              type="submit"
              disabled={inspectLoading || !lockerId.trim()}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {inspectLoading ? "Loading…" : "Inspect"}
            </button>
          </form>
        </div>

        <RecentIdChips
          label="Recent Lockers"
          items={recentIds.lockers}
          currentValue={lockerId}
          onSelect={(id) => {
            setLockerId(id);
            void inspectLocker(id);
          }}
        />

        {inspectError && <ErrorBanner message={inspectError} />}

        {doors && (
          <div className="flex flex-col gap-4 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-700">Total Doors:</span>
                <span className="font-mono font-semibold text-slate-900">
                  {doors.length}
                </span>
              </div>
              <div className="flex-1 min-w-[200px] max-w-md">
                <LockerBaySummary doors={doors} />
              </div>
            </div>

            {doors.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No doors returned for this locker.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {doors.map((door) => (
                  <div
                    key={door._id}
                    className="group rounded-xl border border-slate-200/80 bg-white p-3.5 flex flex-col gap-2 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold text-slate-900">
                        #{door.number}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                        {door.size}
                      </span>
                    </div>
                    <div>
                      <StatusBadge status={door.status} variant="door" />
                    </div>
                    {door.transactionNumber && (
                      <p
                        className="font-mono text-[10px] text-slate-500 truncate"
                        title={door.transactionNumber}
                      >
                        Tx: {door.transactionNumber}
                      </p>
                    )}
                    <div className="mt-auto pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1">
                      <CopyButton value={door._id} label="ID" />
                      <Link
                        href={`/support/door-status?doorId=${encodeURIComponent(door._id)}`}
                        className="text-[11px] font-medium text-sky-600 hover:text-sky-700"
                      >
                        Edit →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bottom Split: Recent Activity + API Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Recent Operations */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Operations</h2>
              <p className="text-xs text-slate-400">Latest actions in this session</p>
            </div>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={() => setActivityOpen(true)}
                className="text-xs font-medium text-sky-600 hover:text-sky-700 cursor-pointer"
              >
                View all ({logs.length})
              </button>
            )}
          </div>

          {logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <p className="text-xs font-medium text-slate-500">No operations recorded yet</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Run a tool or inspect a locker to see live telemetry here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {logs.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                          entry.status === "success" ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                      <span className="text-xs font-semibold text-slate-800 truncate">
                        {entry.title}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 truncate mt-0.5">
                      {entry.targetId}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* API Reference */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Support API Reference</h2>
            <p className="text-xs text-slate-400">
              Active backend endpoints wired to this console
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-2.5 pr-4 font-medium">Method</th>
                  <th className="pb-2.5 pr-4 font-medium">Endpoint</th>
                  <th className="pb-2.5 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80">
                {ENDPOINTS.map((ep) => (
                  <tr key={ep.path} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${ep.badge}`}
                      >
                        {ep.method}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-700 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>{ep.path}</span>
                        <CopyButton value={ep.path} />
                      </div>
                    </td>
                    <td className="py-2.5 text-slate-500">{ep.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
