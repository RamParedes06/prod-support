"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  updateTransactionWash,
  type Transaction,
  type UpdateTransactionWashPayload,
} from "@/lib/api";
import { useSupport } from "@/app/components/SupportProvider";
import {
  ErrorBanner,
  FieldItem,
  PageHero,
  RecentIdChips,
  StatusBadge,
} from "@/app/components/ui";

type NumericFieldKey =
  | "load"
  | "price"
  | "totalPrice"
  | "extraCharge"
  | "totalAmount";

interface NumericFieldConfig {
  key: NumericFieldKey;
  label: string;
  placeholder: string;
  hint?: string;
}

const NUMERIC_FIELDS: NumericFieldConfig[] = [
  {
    key: "load",
    label: "Load",
    placeholder: "e.g. 2",
  },
  {
    key: "price",
    label: "Price",
    placeholder: "e.g. 150",
  },
  {
    key: "totalPrice",
    label: "Total Price",
    placeholder: "e.g. 300",
  },
  {
    key: "extraCharge",
    label: "Extra Charge",
    placeholder: "e.g. 25",
    hint: "Stored as string in orderPricing.extraCharge",
  },
  {
    key: "totalAmount",
    label: "Total Amount",
    placeholder: "e.g. 325",
    hint: "Stored as string in orderPricing.totalAmount",
  },
];

const INITIAL_NUMERIC_VALUES: Record<NumericFieldKey, string> = {
  load: "",
  price: "",
  totalPrice: "",
  extraCharge: "",
  totalAmount: "",
};

function WashSupportContent() {
  const searchParams = useSearchParams();
  const { recentIds, recordOperation } = useSupport();

  const [transactionId, setTransactionId] = useState(
    () => searchParams.get("txId") ?? ""
  );
  const [merchantName, setMerchantName] = useState("");
  const [location, setLocation] = useState("");
  const [numericValues, setNumericValues] = useState<Record<NumericFieldKey, string>>(
    INITIAL_NUMERIC_VALUES
  );
  const [showPreview, setShowPreview] = useState(false);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Transaction | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramTx = searchParams.get("txId");
    if (!paramTx) return;
    const timer = setTimeout(() => setTransactionId(paramTx), 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  const previewPayload = useMemo(() => {
    const payload: UpdateTransactionWashPayload = {};
    if (merchantName.trim()) payload.merchantName = merchantName.trim();
    if (location.trim()) payload.location = location.trim();

    for (const { key } of NUMERIC_FIELDS) {
      const raw = numericValues[key].trim();
      if (raw !== "" && !Number.isNaN(Number(raw))) {
        payload[key] = Number(raw);
      }
    }
    return payload;
  }, [merchantName, location, numericValues]);

  const hasAnyField =
    merchantName.trim().length > 0 ||
    location.trim().length > 0 ||
    NUMERIC_FIELDS.some(({ key }) => numericValues[key].trim().length > 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTx = transactionId.trim();
    if (!trimmedTx || !hasAnyField) return;

    const payload: UpdateTransactionWashPayload = {};
    if (merchantName.trim()) payload.merchantName = merchantName.trim();
    if (location.trim()) payload.location = location.trim();

    for (const { key, label } of NUMERIC_FIELDS) {
      const raw = numericValues[key].trim();
      if (raw === "") continue;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError(`${label} must be a valid number greater than or equal to 0.`);
        return;
      }
      payload[key] = parsed;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const tx = await updateTransactionWash(trimmedTx, payload);
      setResult(tx);
      const updatedKeys = Object.keys(payload).join(", ");
      recordOperation({
        tool: "wash",
        title: "Wash Details Updated",
        targetId: trimmedTx,
        status: "success",
        summary: `Updated ${updatedKeys}`,
        transactionId: trimmedTx,
        lockerId: tx.lockerId,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      recordOperation({
        tool: "wash",
        title: "Wash Update Failed",
        targetId: trimmedTx,
        status: "error",
        summary: msg,
        transactionId: trimmedTx,
      });
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setTransactionId("");
    setMerchantName("");
    setLocation("");
    setNumericValues(INITIAL_NUMERIC_VALUES);
    setResult(null);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-7">
      <PageHero
        badge="Wash Ops"
        badgeColor="bg-cyan-50 text-cyan-700 border-cyan-200/80"
        endpoint="PATCH /transactions/:id/wash"
        title="Wash Support"
        description={
          <>
            Update wash merchant details, load, and order pricing for a transaction
            using its MongoDB{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              _id
            </code>{" "}
            or reference{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              id
            </code>
            . All body fields are optional.
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col gap-6"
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
              placeholder="e.g. QUBE-1234 or 6650ab12cd34ef0012345678"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              required
            />
            <RecentIdChips
              items={recentIds.transactions}
              currentValue={transactionId}
              onSelect={setTransactionId}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="merchantName"
                className="text-sm font-medium text-slate-800"
              >
                Merchant Name{" "}
                <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="merchantName"
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                placeholder="e.g. CleanWash Laundry"
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="location" className="text-sm font-medium text-slate-800">
                Location{" "}
                <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Makati Branch"
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {NUMERIC_FIELDS.map(({ key, label, placeholder, hint }) => (
              <div key={key} className="flex flex-col gap-2">
                <label htmlFor={key} className="text-sm font-medium text-slate-800">
                  {label}{" "}
                  <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id={key}
                  type="number"
                  min="0"
                  step="any"
                  value={numericValues[key]}
                  onChange={(e) =>
                    setNumericValues((prev) => ({
                      ...prev,
                      [key]: e.target.value,
                    }))
                  }
                  placeholder={placeholder}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
                />
                {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={loading || !transactionId.trim() || !hasAnyField}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? "Updating…" : "Update Wash Details"}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Reset
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {showPreview ? "Hide JSON preview" : "Preview JSON payload"}
            </button>
          </div>

          {!hasAnyField && (
            <p className="text-xs text-slate-400 -mt-3">
              Provide at least one field above to submit a wash update.
            </p>
          )}

          {showPreview && (
            <pre className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-slate-100 overflow-x-auto">
              {JSON.stringify(previewPayload, null, 2)}
            </pre>
          )}
        </form>

        {/* Right: Result */}
        <div className="lg:col-span-5 flex flex-col gap-4">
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
                      Wash Details Updated
                    </h2>
                    <p className="text-xs text-slate-400 font-mono">
                      {result.id || result._id}
                    </p>
                  </div>
                </div>
                {result.status && (
                  <StatusBadge status={result.status} variant="transaction" />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result._id && (
                  <FieldItem label="MongoDB _id" value={result._id} mono copyable />
                )}
                {result.id && (
                  <FieldItem label="Reference ID" value={result.id} mono copyable />
                )}
                {result.lockerId && (
                  <FieldItem label="Locker ID" value={result.lockerId} mono />
                )}
                {result.merchantName !== undefined && (
                  <FieldItem label="Merchant Name" value={result.merchantName} />
                )}
                {result.location !== undefined && (
                  <FieldItem label="Location" value={result.location} />
                )}
                {result.load !== undefined && (
                  <FieldItem label="Load" value={String(result.load)} mono />
                )}
                {result.price !== undefined && (
                  <FieldItem label="Price" value={String(result.price)} mono />
                )}
                {result.totalPrice !== undefined && (
                  <FieldItem label="Total Price" value={String(result.totalPrice)} mono />
                )}
                {result.orderPricing?.extraCharge !== undefined && (
                  <FieldItem
                    label="orderPricing.extraCharge"
                    value={String(result.orderPricing.extraCharge)}
                    mono
                  />
                )}
                {result.orderPricing?.totalAmount !== undefined && (
                  <FieldItem
                    label="orderPricing.totalAmount"
                    value={String(result.orderPricing.totalAmount)}
                    mono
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
          ) : (
            !error && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-8 text-center flex flex-col items-center justify-center gap-2">
                <div className="h-10 w-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 6h18" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    <circle cx="12" cy="14" r="3" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-slate-700">
                  No update submitted yet
                </p>
                <p className="text-xs text-slate-400 max-w-xs">
                  Enter a transaction ID and any wash fields you want to patch.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function WashSupportPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-400">
          Loading Wash Support tool…
        </div>
      }
    >
      <WashSupportContent />
    </Suspense>
  );
}
