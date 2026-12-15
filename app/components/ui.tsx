"use client";

import { useState } from "react";
import type { Door, DoorStatus, TransactionStatus } from "@/lib/api";

export const TRANSACTION_STATUS_STYLES: Record<TransactionStatus, string> = {
  READY_FOR_PICKUP: "bg-amber-50 text-amber-700 border-amber-200/90",
  COMPLETED: "bg-sky-50 text-sky-700 border-sky-200/90",
  pending: "bg-amber-50 text-amber-700 border-amber-200/90",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200/90",
  completed: "bg-sky-50 text-sky-700 border-sky-200/90",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200/90",
  expired: "bg-slate-100 text-slate-600 border-slate-200/90",
};

export const DOOR_STATUS_STYLES: Record<DoorStatus, string> = {
  available: "bg-emerald-50 text-emerald-700 border-emerald-200/90",
  occupied: "bg-rose-50 text-rose-700 border-rose-200/90",
  penciled: "bg-violet-50 text-violet-700 border-violet-200/90",
  maintenance: "bg-amber-50 text-amber-700 border-amber-200/90",
  reserved: "bg-sky-50 text-sky-700 border-sky-200/90",
};

export const DOOR_DOT_STYLES: Record<DoorStatus, string> = {
  available: "bg-emerald-500",
  occupied: "bg-rose-500",
  penciled: "bg-violet-500",
  maintenance: "bg-amber-500",
  reserved: "bg-sky-500",
};

export function StatusBadge({
  status,
  variant = "auto",
}: {
  status: string;
  variant?: "auto" | "door" | "transaction";
}) {
  const style =
    variant === "door"
      ? DOOR_STATUS_STYLES[status as DoorStatus]
      : variant === "transaction"
      ? TRANSACTION_STATUS_STYLES[status as TransactionStatus]
      : TRANSACTION_STATUS_STYLES[status as TransactionStatus] ??
        DOOR_STATUS_STYLES[status as DoorStatus];

  const dot = DOOR_DOT_STYLES[status as DoorStatus];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        style ?? "bg-slate-100 text-slate-600 border-slate-200/90"
      }`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
      <span>{status}</span>
    </span>
  );
}

export function CopyButton({
  value,
  label,
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      className={`inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:border-slate-300 hover:text-slate-800 transition-colors cursor-pointer ${className}`}
    >
      {copied ? (
        <>
          <svg className="h-3 w-3 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          {label && <span>{label}</span>}
        </>
      )}
    </button>
  );
}

export function FieldItem({
  label,
  value,
  mono,
  copyable,
}: {
  label: string;
  value: string;
  mono?: boolean;
  copyable?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
          {label}
        </span>
        {copyable && value && value !== "null" && <CopyButton value={value} />}
      </div>
      <span
        className={`text-slate-800 break-all ${
          mono ? "font-mono text-xs" : "text-sm font-medium"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function RecentIdChips({
  label = "Recent",
  items,
  onSelect,
  currentValue,
}: {
  label?: string;
  items: string[];
  onSelect: (value: string) => void;
  currentValue?: string;
}) {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
      <span className="text-[11px] font-medium text-slate-400 mr-0.5">{label}:</span>
      {items.map((item) => {
        const active = currentValue?.trim() === item;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onSelect(item)}
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer ${
              active
                ? "border-sky-300 bg-sky-50 text-sky-700 font-semibold"
                : "border-slate-200/80 bg-slate-50 text-slate-600 hover:bg-white hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            {item.length > 16 ? `${item.slice(0, 8)}…${item.slice(-5)}` : item}
          </button>
        );
      })}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3.5 text-sm text-rose-800 shadow-xs">
      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 text-xs font-bold">
        !
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-rose-900">Operation Failed</p>
        <p className="text-rose-700 text-xs mt-0.5 break-words">{message}</p>
      </div>
    </div>
  );
}

export function LockerBaySummary({ doors }: { doors: Door[] }) {
  if (doors.length === 0) return null;
  const counts: Record<DoorStatus, number> = {
    available: 0,
    occupied: 0,
    penciled: 0,
    maintenance: 0,
    reserved: 0,
  };
  for (const d of doors) {
    if (d.status in counts) counts[d.status]++;
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
        {(Object.keys(counts) as DoorStatus[]).map((status) => {
          const count = counts[status];
          if (count === 0) return null;
          const pct = (count / doors.length) * 100;
          return (
            <div
              key={status}
              style={{ width: `${pct}%` }}
              className={`${DOOR_DOT_STYLES[status]} transition-all`}
              title={`${status}: ${count}`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
        {(Object.keys(counts) as DoorStatus[]).map((status) => {
          if (counts[status] === 0) return null;
          return (
            <span key={status} className="inline-flex items-center gap-1.5 capitalize">
              <span className={`h-2 w-2 rounded-full ${DOOR_DOT_STYLES[status]}`} />
              <span>
                {status}: <strong className="text-slate-700 font-semibold">{counts[status]}</strong>
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function PageHero({
  badge,
  badgeColor = "bg-sky-50 text-sky-700 border-sky-200/80",
  endpoint,
  title,
  description,
}: {
  badge: string;
  badgeColor?: string;
  endpoint: string;
  title: string;
  description: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5 pb-1">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${badgeColor}`}
        >
          {badge}
        </span>
        <code className="rounded-md border border-slate-200/80 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600">
          {endpoint}
        </code>
      </div>
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
        {title}
      </h1>
      <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">{description}</p>
    </div>
  );
}
