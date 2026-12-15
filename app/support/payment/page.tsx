"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  addTransactionPayment,
  type AddTransactionPaymentPayload,
  type Payment,
  type Transaction,
} from "@/lib/api";
import { useSupport } from "@/app/components/SupportProvider";
import {
  ErrorBanner,
  FieldItem,
  PageHero,
  RecentIdChips,
  StatusBadge,
} from "@/app/components/ui";

const CHANNEL_SUGGESTIONS = ["GCashMB", "QRPh", "Maya", "cash"];
const TYPE_SUGGESTIONS = ["payment"];
const STATUS_SUGGESTIONS = ["SUCCESS", "PENDING", "FAILED"];

function ChipButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
        active
          ? "border-violet-300 bg-violet-50 text-violet-700"
          : "border-slate-200/80 bg-slate-50 text-slate-500 hover:bg-white hover:text-slate-700"
      }`}
    >
      {label}
    </button>
  );
}

function AddPaymentContent() {
  const searchParams = useSearchParams();
  const { recentIds, recordOperation } = useSupport();

  const [transactionId, setTransactionId] = useState(() => searchParams.get("txId") ?? "");
  const [paymentId, setPaymentId] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentChannel, setPaymentChannel] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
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

  const hasPaymentIdentifier =
    paymentId.trim().length > 0 || referenceNumber.trim().length > 0;

  const previewPayload = useMemo(() => {
    const payload: AddTransactionPaymentPayload = {};
    if (paymentId.trim()) payload.paymentId = paymentId.trim();
    if (referenceNumber.trim()) payload.referenceNumber = referenceNumber.trim();
    if (amount.trim() !== "" && !Number.isNaN(Number(amount))) {
      payload.amount = Number(amount);
    }
    if (paymentChannel.trim()) payload.paymentChannel = paymentChannel.trim();
    if (type.trim()) payload.type = type.trim();
    if (status.trim()) payload.status = status.trim();
    return payload;
  }, [paymentId, referenceNumber, amount, paymentChannel, type, status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTx = transactionId.trim();
    if (!trimmedTx || !hasPaymentIdentifier) return;

    const payload: AddTransactionPaymentPayload = {};
    if (paymentId.trim()) payload.paymentId = paymentId.trim();
    if (referenceNumber.trim()) payload.referenceNumber = referenceNumber.trim();

    if (amount.trim() !== "") {
      const parsedAmount = Number(amount);
      if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
        setError("Amount must be a number greater than or equal to 0.");
        return;
      }
      payload.amount = parsedAmount;
    }

    if (paymentChannel.trim()) payload.paymentChannel = paymentChannel.trim();
    if (type.trim()) payload.type = type.trim();
    if (status.trim()) payload.status = status.trim();

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const tx = await addTransactionPayment(trimmedTx, payload);
      setResult(tx);
      recordOperation({
        tool: "payment",
        title: "Payment Reference Attached",
        targetId: trimmedTx,
        status: "success",
        summary: `Attached ${payload.paymentId ?? payload.referenceNumber}${
          payload.paymentChannel ? ` via ${payload.paymentChannel}` : ""
        }`,
        transactionId: trimmedTx,
        lockerId: tx.lockerId,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(msg);
      recordOperation({
        tool: "payment",
        title: "Payment Attach Failed",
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
    setPaymentId("");
    setReferenceNumber("");
    setAmount("");
    setPaymentChannel("");
    setType("");
    setStatus("");
    setResult(null);
    setError(null);
  }

  const returnedPayments: Payment[] = result
    ? result.payments && result.payments.length > 0
      ? result.payments
      : result.payment
      ? [result.payment]
      : []
    : [];

  return (
    <div className="flex flex-col gap-7">
      <PageHero
        badge="Payment Ops"
        badgeColor="bg-violet-50 text-violet-700 border-violet-200/80"
        endpoint="PATCH /support/transactions/:id/payment"
        title="Add Payment / Reference"
        description={
          <>
            Attach a{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              paymentId
            </code>{" "}
            or{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              referenceNumber
            </code>{" "}
            to a transaction using its MongoDB{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              _id
            </code>{" "}
            or reference{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              id
            </code>{" "}
            (e.g.{" "}
            <code className="font-mono text-xs bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              QUBE-1234
            </code>
            ).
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

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200/70 bg-slate-50/50 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="paymentId" className="text-xs font-semibold text-slate-700">
                  Payment ID
                </label>
                <input
                  id="paymentId"
                  type="text"
                  value={paymentId}
                  onChange={(e) => setPaymentId(e.target.value)}
                  placeholder="Stored as Payment.id"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="referenceNumber"
                  className="text-xs font-semibold text-slate-700"
                >
                  Reference Number
                </label>
                <input
                  id="referenceNumber"
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="Stored as Payment.narwhalId"
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              At least one of Payment ID or Reference Number is required. If only one is
              provided, the same value is used for both{" "}
              <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded">
                id
              </code>{" "}
              and{" "}
              <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded">
                narwhalId
              </code>
              .
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="amount" className="text-sm font-medium text-slate-800">
                Amount{" "}
                <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="amount"
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Defaults to totalAmount (or 0)"
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="paymentChannel"
                className="text-sm font-medium text-slate-800"
              >
                Payment Channel{" "}
                <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="paymentChannel"
                type="text"
                value={paymentChannel}
                onChange={(e) => setPaymentChannel(e.target.value)}
                placeholder="e.g. GCashMB, QRPh, Maya, cash"
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              />
              <div className="flex flex-wrap gap-1.5">
                {CHANNEL_SUGGESTIONS.map((ch) => (
                  <ChipButton
                    key={ch}
                    label={ch}
                    active={paymentChannel === ch}
                    onClick={() => setPaymentChannel(paymentChannel === ch ? "" : ch)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor="paymentType" className="text-sm font-medium text-slate-800">
                Type <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="paymentType"
                type="text"
                value={type}
                onChange={(e) => setType(e.target.value)}
                placeholder="Defaults to payment"
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              />
              <div className="flex flex-wrap gap-1.5">
                {TYPE_SUGGESTIONS.map((t) => (
                  <ChipButton
                    key={t}
                    label={t}
                    active={type === t}
                    onClick={() => setType(type === t ? "" : t)}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="paymentStatus"
                className="text-sm font-medium text-slate-800"
              >
                Status{" "}
                <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="paymentStatus"
                type="text"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                placeholder="Defaults to SUCCESS"
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              />
              <div className="flex flex-wrap gap-1.5">
                {STATUS_SUGGESTIONS.map((s) => (
                  <ChipButton
                    key={s}
                    label={s}
                    active={status === s}
                    onClick={() => setStatus(status === s ? "" : s)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={loading || !transactionId.trim() || !hasPaymentIdentifier}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? "Saving…" : "Add Payment"}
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

          {showPreview && (
            <pre className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-slate-100 overflow-x-auto">
              {JSON.stringify(previewPayload, null, 2)}
            </pre>
          )}
        </form>

        {/* Right: Result / Payment Records */}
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
                      Payment Attached
                    </h2>
                    <p className="text-xs text-slate-400">Transaction updated</p>
                  </div>
                </div>
                {result.status && (
                  <StatusBadge status={result.status} variant="transaction" />
                )}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {result._id && (
                  <FieldItem label="MongoDB _id" value={result._id} mono copyable />
                )}
                {result.id && (
                  <FieldItem label="Reference ID" value={result.id} mono copyable />
                )}
                {result.lockerId && (
                  <FieldItem label="Locker ID" value={result.lockerId} mono copyable />
                )}
                {result.qpin && <FieldItem label="QPIN" value={result.qpin} mono copyable />}
                {result.updatedAt && (
                  <FieldItem
                    label="Updated At"
                    value={new Date(result.updatedAt).toLocaleString()}
                  />
                )}
              </div>

              {returnedPayments.length > 0 && (
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Payment Record{returnedPayments.length > 1 ? "s" : ""} (
                    {returnedPayments.length})
                  </p>
                  <div className="flex flex-col gap-2.5">
                    {returnedPayments.map((p, idx) => (
                      <div
                        key={p._id ?? p.id ?? idx}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                      >
                        {p.id && <FieldItem label="Payment ID" value={p.id} mono copyable />}
                        {p.narwhalId && (
                          <FieldItem
                            label="narwhalId"
                            value={p.narwhalId}
                            mono
                            copyable
                          />
                        )}
                        {typeof p.amount === "number" && (
                          <FieldItem label="Amount" value={String(p.amount)} mono />
                        )}
                        {p.paymentChannel && (
                          <FieldItem label="Channel" value={p.paymentChannel} />
                        )}
                        {p.type && <FieldItem label="Type" value={p.type} mono />}
                        {p.status && <FieldItem label="Status" value={p.status} mono />}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            !error && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 p-8 text-center flex flex-col items-center justify-center min-h-[280px]">
                <div className="h-10 w-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect width="20" height="14" x="2" y="5" rx="2" />
                    <line x1="2" x2="22" y1="10" y2="10" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-slate-700">
                  Awaiting payment submission
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Attach a paymentId or referenceNumber to see the updated transaction
                  and attached payment records here.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function AddPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-400">
          Loading Payment & Reference tool…
        </div>
      }
    >
      <AddPaymentContent />
    </Suspense>
  );
}
