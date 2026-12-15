"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  assignDoors,
  getDoors,
  type Door,
  type DoorStatus,
  type Transaction,
} from "@/lib/api";
import { useSupport } from "@/app/components/SupportProvider";
import {
  ErrorBanner,
  FieldItem,
  LockerBaySummary,
  PageHero,
  RecentIdChips,
  StatusBadge,
} from "@/app/components/ui";

type Step = "lookup" | "select" | "done";
type DoorFilter = "all" | "available" | "unavailable";

function DoorCard({
  door,
  selected,
  onToggle,
}: {
  door: Door;
  selected: boolean;
  onToggle: () => void;
}) {
  const unavailable = door.status !== "available";

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={unavailable}
      title={unavailable ? `Door is ${door.status}` : `Select Door #${door.number}`}
      className={`relative flex flex-col gap-2 rounded-2xl border p-4 text-left transition-all focus:outline-none focus:ring-4 focus:ring-sky-500/15 ${
        unavailable
          ? "opacity-55 cursor-not-allowed border-slate-200/70 bg-slate-50/70"
          : selected
          ? "border-sky-400 bg-sky-50/70 text-slate-900 shadow-[0_4px_14px_rgba(2,132,199,0.1)] ring-2 ring-sky-400/30 cursor-pointer"
          : "border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-xs cursor-pointer"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-900">#{door.number}</span>
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
          {door.size}
        </span>
      </div>

      <div>
        <StatusBadge status={door.status} variant="door" />
      </div>

      {door.transactionNumber && (
        <span className="text-[11px] font-mono text-slate-400 truncate">
          Tx: {door.transactionNumber}
        </span>
      )}

      {selected && (
        <span className="absolute -top-2 -right-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-white text-[11px] font-bold shadow-xs">
          ✓
        </span>
      )}
    </button>
  );
}

function DoorAssignContent() {
  const searchParams = useSearchParams();
  const { recentIds, recordOperation } = useSupport();

  const [step, setStep] = useState<Step>("lookup");
  const [transactionId, setTransactionId] = useState(() => searchParams.get("txId") ?? "");
  const [lockerId, setLockerId] = useState(() => searchParams.get("lockerId") ?? "");

  const [doors, setDoors] = useState<Door[]>([]);
  const [doorFilter, setDoorFilter] = useState<DoorFilter>("all");
  const [selectedDoorIds, setSelectedDoorIds] = useState<Set<string>>(new Set());
  const [doorStatus, setDoorStatus] = useState<DoorStatus>("occupied");

  const [loadingDoors, setLoadingDoors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Transaction | null>(null);

  useEffect(() => {
    const paramTx = searchParams.get("txId");
    const paramLocker = searchParams.get("lockerId");
    if (!paramTx && !paramLocker) return;
    const timer = setTimeout(() => {
      if (paramTx) setTransactionId(paramTx);
      if (paramLocker) setLockerId(paramLocker);
    }, 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const tx = transactionId.trim();
    const lk = lockerId.trim();
    if (!tx || !lk) return;

    setLoadingDoors(true);
    setError(null);
    setDoors([]);
    setSelectedDoorIds(new Set());

    try {
      const fetched = await getDoors(lk);
      setDoors(fetched);
      setStep("select");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch doors");
    } finally {
      setLoadingDoors(false);
    }
  }

  function toggleDoor(doorId: string) {
    setSelectedDoorIds((prev) => {
      const next = new Set(prev);
      if (next.has(doorId)) next.delete(doorId);
      else next.add(doorId);
      return next;
    });
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (selectedDoorIds.size === 0) return;

    const txTrimmed = transactionId.trim();
    const lkTrimmed = lockerId.trim();
    setSubmitting(true);
    setError(null);

    try {
      const tx = await assignDoors(
        txTrimmed,
        Array.from(selectedDoorIds),
        doorStatus
      );
      setResult(tx);
      setStep("done");
      recordOperation({
        tool: "doors",
        title: "Doors Assigned",
        targetId: txTrimmed,
        status: "success",
        summary: `Assigned ${selectedDoorIds.size} door(s) on ${lkTrimmed} as ${doorStatus}`,
        transactionId: txTrimmed,
        lockerId: lkTrimmed,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Assignment failed";
      setError(msg);
      recordOperation({
        tool: "doors",
        title: "Door Assignment Failed",
        targetId: txTrimmed,
        status: "error",
        summary: msg,
        transactionId: txTrimmed,
        lockerId: lkTrimmed,
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setStep("lookup");
    setTransactionId("");
    setLockerId("");
    setDoors([]);
    setDoorFilter("all");
    setSelectedDoorIds(new Set());
    setResult(null);
    setError(null);
    setDoorStatus("occupied");
  }

  const availableCount = doors.filter((d) => d.status === "available").length;
  const filteredDoors = useMemo(() => {
    if (doorFilter === "available") return doors.filter((d) => d.status === "available");
    if (doorFilter === "unavailable")
      return doors.filter((d) => d.status !== "available");
    return doors;
  }, [doors, doorFilter]);

  return (
    <div className="flex flex-col gap-7">
      <PageHero
        badge="Locker Bay Ops"
        badgeColor="bg-emerald-50 text-emerald-700 border-emerald-200/80"
        endpoint="PATCH /support/transactions/:id/doors"
        title="Door Assignment"
        description="Assign one or more available doors from a locker to a transaction. Only doors belonging to the specified locker are shown — cross-locker assignment is rejected by the API."
      />

      {/* Stepper */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {(["lookup", "select", "done"] as Step[]).map((s, i) => {
          const labels: Record<Step, string> = {
            lookup: "1. Identify Target",
            select: "2. Select Doors",
            done: "3. Confirmed",
          };
          const active = step === s;
          const past =
            (s === "lookup" && (step === "select" || step === "done")) ||
            (s === "select" && step === "done");

          return (
            <div key={s} className="flex items-center gap-2">
              {i > 0 && <span className="text-slate-300">›</span>}
              <span
                className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                  active
                    ? "bg-sky-50 text-sky-700 border border-sky-200/90 shadow-2xs"
                    : past
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                    : "bg-white border border-slate-200/70 text-slate-400"
                }`}
              >
                {past ? "✓ " : ""}
                {labels[s]}
              </span>
            </div>
          );
        })}
      </div>

      {/* STEP 1 */}
      {step === "lookup" && (
        <form
          onSubmit={handleLookup}
          className="max-w-2xl rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-5"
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
              placeholder="MongoDB _id or reference id"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              required
            />
            <RecentIdChips
              items={recentIds.transactions}
              currentValue={transactionId}
              onSelect={setTransactionId}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="lockerId" className="text-sm font-medium text-slate-800">
              Locker ID <span className="text-rose-500">*</span>
            </label>
            <input
              id="lockerId"
              type="text"
              value={lockerId}
              onChange={(e) => setLockerId(e.target.value)}
              placeholder="e.g. locker_stamford_01"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              required
            />
            <RecentIdChips
              items={recentIds.lockers}
              currentValue={lockerId}
              onSelect={setLockerId}
            />
            <p className="text-xs text-slate-400">
              Doors fetched here are scoped strictly to this locker.
            </p>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={loadingDoors || !transactionId.trim() || !lockerId.trim()}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {loadingDoors ? "Loading doors…" : "Fetch Locker Doors →"}
            </button>
          </div>
        </form>
      )}

      {/* STEP 2 */}
      {step === "select" && (
        <form onSubmit={handleAssign} className="flex flex-col gap-6">
          {/* Context summary */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Transaction
                </span>
                <p className="font-mono text-xs text-slate-800 mt-1 truncate">
                  {transactionId}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Locker
                </span>
                <p className="font-mono text-xs text-slate-800 mt-1 truncate">
                  {lockerId}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Available
                </span>
                <p className="text-sm font-semibold text-emerald-600 mt-0.5 tabular-nums">
                  {availableCount} / {doors.length}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Selected
                </span>
                <p className="text-sm font-semibold text-sky-600 mt-0.5 tabular-nums">
                  {selectedDoorIds.size}
                </p>
              </div>
            </div>
            <LockerBaySummary doors={doors} />
          </div>

          {/* Filter bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-200/80 bg-white p-1">
              {(["all", "available", "unavailable"] as DoorFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDoorFilter(f)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    doorFilter === f
                      ? "bg-slate-900 text-white"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            {selectedDoorIds.size > 0 && (
              <button
                type="button"
                onClick={() => setSelectedDoorIds(new Set())}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear selection ({selectedDoorIds.size})
              </button>
            )}
          </div>

          {/* Door grid */}
          {filteredDoors.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
              No doors match the current filter.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {filteredDoors.map((door) => (
                <DoorCard
                  key={door._id}
                  door={door}
                  selected={selectedDoorIds.has(door._id)}
                  onToggle={() => toggleDoor(door._id)}
                />
              ))}
            </div>
          )}

          {/* Action bar */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5 sm:w-64">
              <label htmlFor="doorStatus" className="text-xs font-semibold text-slate-700">
                Set assigned door status to
              </label>
              <select
                id="doorStatus"
                value={doorStatus}
                onChange={(e) => setDoorStatus(e.target.value as DoorStatus)}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              >
                <option value="occupied">occupied (default)</option>
                <option value="reserved">reserved</option>
                <option value="maintenance">maintenance</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Start Over
              </button>
              <button
                type="submit"
                disabled={submitting || selectedDoorIds.size === 0}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting
                  ? "Assigning…"
                  : `Assign ${selectedDoorIds.size} Door${selectedDoorIds.size !== 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* STEP 3 */}
      {step === "done" && result && (
        <div className="max-w-2xl flex flex-col gap-5">
          <div className="rounded-2xl border border-emerald-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold border border-emerald-200">
                  ✓
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Doors Assigned</h2>
                  <p className="text-xs text-slate-400">
                    Transaction updated with {result.doors.length} door(s)
                  </p>
                </div>
              </div>
              <StatusBadge status={result.status} variant="transaction" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldItem label="Transaction _id" value={result._id} mono copyable />
              <FieldItem label="Reference ID" value={result.id} mono copyable />
              <FieldItem label="Locker ID" value={result.lockerId} mono copyable />
              <FieldItem label="Status" value={result.status} />
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">
                Assigned Doors ({result.doors.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {result.doors.map((d) => (
                  <div
                    key={d._id}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-semibold text-slate-800">
                      #{d.number}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="capitalize text-slate-600">{d.size}</span>
                    <StatusBadge status={d.status} variant="door" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-sky-700 transition-colors cursor-pointer"
            >
              New Assignment
            </button>
          </div>
        </div>
      )}

      {error && <ErrorBanner message={error} />}
    </div>
  );
}

export default function DoorAssignPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-400">
          Loading Door Assignment tool…
        </div>
      }
    >
      <DoorAssignContent />
    </Suspense>
  );
}
