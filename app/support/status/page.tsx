"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  updateTransactionStatus,
  type Transaction,
  type TransactionStatus,
} from "@/lib/api";
import { useSupport } from "@/app/components/SupportProvider";
import {
  ErrorBanner,
  FieldItem,
  PageHero,
  RecentIdChips,
  StatusBadge,
} from "@/app/components/ui";

const STATUS_OPTIONS: {
  value: TransactionStatus;
  label: string;
  description: string;
  ring: string;
}[] = [
  {
    value: "READY_FOR_PICKUP",
    label: "READY_FOR_PICKUP",
    description: "Marks parcel as deposited and ready for customer retrieval.",
    ring: "border-amber-300 bg-amber-50/70 text-amber-900 ring-2 ring-amber-400/25",
  },
  {
    value: "COMPLETED",
    label: "COMPLETED",
    description: "Closes out the transaction after pickup or manual resolution.",
    ring: "border-sky-300 bg-sky-50/70 text-sky-900 ring-2 ring-sky-400/25",
  },
];

function StatusChangeContent() {
  const searchParams = useSearchParams();
  const { recentIds, recordOperation } = useSupport();

  const [transactionId, setTransactionId] = useState(() => searchParams.get("txId") ?? "");
  const [selectedStatus, setSelectedStatus] =
    useState<TransactionStatus>("READY_FOR_PICKUP");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Transaction | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramTx = searchParams.get("txId");
    if (!paramTx) return;
    const timer = setTimeout(() => setTransactionId(paramTx), 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = transactionId.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const tx = await updateTransactionStatus(trimmed, selectedStatus);
      setResult(tx);
      recordOperation({
        tool: "status",
        title: "Transaction Status Updated",
        targetId: trimmed,
        status: "success",
        summary: `Set status to ${tx.status}`,
        transactionId: trimmed,
        lockerId: tx.lockerId,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      recordOperation({
        tool: "status",
        title: "Status Update Failed",
        targetId: trimmed,
        status: "error",
        summary: msg,
        transactionId: trimmed,
      });
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setTransactionId("");
    setSelectedStatus("READY_FOR_PICKUP");
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-7">
      <PageHero
        badge="Transaction Ops"
        badgeColor="bg-sky-50 text-sky-700 border-sky-200/80"
        endpoint="PATCH /support/transactions/:id/status"
        title="Transaction Status Change"
        description={
          <>
            Look up a transaction by MongoDB{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              _id
            </code>{" "}
            or reference{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              id
            </code>{" "}
            and transition its status. A history record is appended automatically.
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="txId" className="text-sm font-medium text-slate-800">
              Transaction ID <span className="text-rose-500">*</span>
            </label>
            <input
              id="txId"
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder="e.g. 6650ab12cd34ef0012345678 or QUBE-1234"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              required
            />
            <RecentIdChips
              items={recentIds.transactions}
              currentValue={transactionId}
              onSelect={setTransactionId}
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-medium text-slate-800">Target Status</span>
            <div className="grid grid-cols-1 gap-2.5">
              {STATUS_OPTIONS.map((opt) => {
                const active = selectedStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedStatus(opt.value)}
                    className={`flex flex-col gap-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      active
                        ? opt.ring
                        : "border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">{opt.label}</span>
                      {active && (
                        <span className="text-[11px] font-semibold">Selected ✓</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{opt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading || !transactionId.trim()}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? "Updating…" : "Update Status"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Reset
            </button>
          </div>
        </form>

        {/* Result / Inspector Panel */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {error && <ErrorBanner message={error} />}

          {result ? (
            <div className="rounded-2xl border border-emerald-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold border border-emerald-200">
                    ✓
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Transaction Updated
                    </h2>
                    <p className="text-xs text-slate-400">Status transition applied</p>
                  </div>
                </div>
                <StatusBadge status={result.status} variant="transaction" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldItem label="MongoDB _id" value={result._id} mono copyable />
                <FieldItem label="Reference ID" value={result.id} mono copyable />
                <FieldItem label="Locker ID" value={result.lockerId} mono copyable />
                <FieldItem label="QPIN" value={result.qpin} mono copyable />
                <div className="sm:col-span-2">
                  <FieldItem
                    label="Updated At"
                    value={new Date(result.updatedAt).toLocaleString()}
                  />
                </div>
              </div>

              {result.doors.length > 0 && (
                <div className="border-t border-slate-100 pt-4">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
                    Assigned Doors ({result.doors.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.doors.map((d) => (
                      <div
                        key={d._id}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-1.5 text-xs"
                      >
                        <span className="font-mono font-semibold text-slate-800">
                          #{d.number}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="capitalize text-slate-600">{d.size}</span>
                        <StatusBadge status={d.status} variant="door" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            !error && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 p-8 text-center flex flex-col items-center justify-center min-h-[260px]">
                <div className="h-10 w-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-slate-700">
                  Awaiting transaction update
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Submit a transaction ID and target status to inspect the updated record,
                  QPIN, and assigned doors here.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function StatusChangePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-400">
          Loading Transaction Status tool…
        </div>
      }
    >
      <StatusChangeContent />
    </Suspense>
  );
}
