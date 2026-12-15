"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  getDoors,
  updateDoorStatus,
  type Door,
  type SupportDoorStatus,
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

const STATUS_OPTIONS: {
  value: SupportDoorStatus;
  description: string;
  activeRing: string;
}[] = [
  {
    value: "available",
    description:
      "Clears transactionNumber, penciledBy, and penciledUntil (null) and publishes doorEvents.publish.",
    activeRing:
      "border-emerald-300 bg-emerald-50/70 text-emerald-900 ring-2 ring-emerald-400/25",
  },
  {
    value: "occupied",
    description: "Marks the door as actively occupied by a parcel.",
    activeRing:
      "border-rose-300 bg-rose-50/70 text-rose-900 ring-2 ring-rose-400/25",
  },
  {
    value: "penciled",
    description: "Marks the door as temporarily penciled/held.",
    activeRing:
      "border-violet-300 bg-violet-50/70 text-violet-900 ring-2 ring-violet-400/25",
  },
];

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

function DoorStatusContent() {
  const searchParams = useSearchParams();
  const { recentIds, recordOperation } = useSupport();

  const [doorId, setDoorId] = useState(() => searchParams.get("doorId") ?? "");
  const [selectedStatus, setSelectedStatus] =
    useState<SupportDoorStatus>("available");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Door | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Locker lookup helper
  const [lockerId, setLockerId] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupDoors, setLookupDoors] = useState<Door[] | null>(null);

  useEffect(() => {
    const paramDoor = searchParams.get("doorId");
    if (!paramDoor) return;
    const timer = setTimeout(() => setDoorId(paramDoor), 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = doorId.trim();
    if (!trimmed) return;

    if (!OBJECT_ID_REGEX.test(trimmed)) {
      setError("Door ID must be a valid 24-character MongoDB ObjectId.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const door = await updateDoorStatus(trimmed, selectedStatus);
      setResult(door);
      // Update door in lookup grid if loaded
      setLookupDoors((prev) =>
        prev ? prev.map((d) => (d._id === door._id ? door : d)) : prev
      );
      recordOperation({
        tool: "door-status",
        title: "Door Status Updated",
        targetId: trimmed,
        status: "success",
        summary: `Door #${door.number} set to ${door.status}`,
        doorId: trimmed,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      recordOperation({
        tool: "door-status",
        title: "Door Status Failed",
        targetId: trimmed,
        status: "error",
        summary: msg,
        doorId: trimmed,
      });
    } finally {
      setLoading(false);
    }
  }

  async function fetchLockerDoors(targetLocker: string) {
    const trimmedLocker = targetLocker.trim();
    if (!trimmedLocker) return;

    setLookupLoading(true);
    setLookupError(null);
    setLookupDoors(null);

    try {
      const doors = await getDoors(trimmedLocker);
      setLookupDoors(doors);
      recordOperation({
        tool: "lookup",
        title: "Fetched Locker Doors",
        targetId: trimmedLocker,
        status: "success",
        summary: `Loaded ${doors.length} door(s)`,
        lockerId: trimmedLocker,
      });
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Failed to fetch doors");
    } finally {
      setLookupLoading(false);
    }
  }

  function handleReset() {
    setDoorId("");
    setSelectedStatus("available");
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-7">
      <PageHero
        badge="Door Ops"
        badgeColor="bg-amber-50 text-amber-700 border-amber-200/80"
        endpoint="PATCH /support/doors/status"
        title="Door Status Change"
        description={
          <>
            Enter a door MongoDB{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              _id
            </code>{" "}
            directly or pick a door from the Locker Bay Finder to update its status.
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Update Form */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-6"
          >
            <div className="flex flex-col gap-2">
              <label htmlFor="doorId" className="text-sm font-medium text-slate-800">
                Door ID <span className="text-rose-500">*</span>
              </label>
              <input
                id="doorId"
                type="text"
                value={doorId}
                onChange={(e) => setDoorId(e.target.value)}
                placeholder="24-char MongoDB ObjectId (e.g. 6650ab12cd34ef0012345678)"
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
                required
              />
              <RecentIdChips
                items={recentIds.doors}
                currentValue={doorId}
                onSelect={setDoorId}
              />
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-sm font-medium text-slate-800">New Status</span>
              <div className="flex flex-col gap-2">
                {STATUS_OPTIONS.map((opt) => {
                  const active = selectedStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedStatus(opt.value)}
                      className={`flex flex-col gap-1 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        active
                          ? opt.activeRing
                          : "border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold capitalize">
                          {opt.value}
                        </span>
                        {active && (
                          <span className="text-[11px] font-semibold">Selected ✓</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={loading || !doorId.trim()}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? "Updating…" : "Update Door Status"}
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

          {error && <ErrorBanner message={error} />}

          {result && (
            <div className="rounded-2xl border border-emerald-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold border border-emerald-200">
                    ✓
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Door Status Updated
                    </h2>
                    <p className="text-xs text-slate-400">Door #{result.number}</p>
                  </div>
                </div>
                <StatusBadge status={result.status} variant="door" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldItem label="Door _id" value={result._id} mono copyable />
                <FieldItem label="Door Number" value={`#${result.number}`} mono />
                <FieldItem label="Size" value={result.size} />
                <FieldItem
                  label="Transaction Number"
                  value={result.transactionNumber ?? "null"}
                  mono
                  copyable={Boolean(result.transactionNumber)}
                />
                {result.penciledBy !== undefined && (
                  <FieldItem
                    label="Penciled By"
                    value={result.penciledBy ?? "null"}
                    mono
                  />
                )}
                {result.penciledUntil !== undefined && (
                  <FieldItem
                    label="Penciled Until"
                    value={
                      result.penciledUntil
                        ? new Date(result.penciledUntil).toLocaleString()
                        : "null"
                    }
                    mono={!result.penciledUntil}
                  />
                )}
                {result.updatedAt && (
                  <div className="sm:col-span-2">
                    <FieldItem
                      label="Updated At"
                      value={new Date(result.updatedAt).toLocaleString()}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Locker Door Finder */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Locker Door Finder</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Fetch doors for any locker and click a door to populate the Door ID field.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchLockerDoors(lockerId);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={lockerId}
              onChange={(e) => setLockerId(e.target.value)}
              placeholder="e.g. locker_stamford_01"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              required
            />
            <button
              type="submit"
              disabled={lookupLoading || !lockerId.trim()}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              {lookupLoading ? "Loading…" : "Fetch Doors"}
            </button>
          </form>

          <RecentIdChips
            label="Recent Lockers"
            items={recentIds.lockers}
            currentValue={lockerId}
            onSelect={(id) => {
              setLockerId(id);
              void fetchLockerDoors(id);
            }}
          />

          {lookupError && <ErrorBanner message={lookupError} />}

          {lookupDoors && (
            <div className="flex flex-col gap-3 pt-1">
              <LockerBaySummary doors={lookupDoors} />

              {lookupDoors.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No doors found for this locker.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pr-1 ops-scroll">
                  {lookupDoors.map((d) => {
                    const isSelected = doorId.trim() === d._id;
                    return (
                      <button
                        key={d._id}
                        type="button"
                        onClick={() => setDoorId(d._id)}
                        className={`flex flex-col gap-1.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-sky-400 bg-sky-50/70 ring-2 ring-sky-400/30"
                            : "border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-slate-900">
                            #{d.number}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                            {d.size}
                          </span>
                        </div>
                        <StatusBadge status={d.status} variant="door" />
                        <span className="text-[10px] font-mono text-slate-400 truncate">
                          {d._id}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {!lookupDoors && !lookupError && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
              <p className="text-xs text-slate-400">
                Enter a Locker ID above to browse its doors and click-to-select.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DoorStatusPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-400">
          Loading Door Status tool…
        </div>
      }
    >
      <DoorStatusContent />
    </Suspense>
  );
}
