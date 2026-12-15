"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { loginSupport } from "@/lib/api";
import { useSupport } from "@/app/components/SupportProvider";
import { ErrorBanner } from "@/app/components/ui";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth, authHydrated, setAuthSession, recordOperation } = useSupport();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPath = searchParams.get("next") || "/";

  useEffect(() => {
    if (authHydrated && auth) {
      router.replace(nextPath);
    }
  }, [authHydrated, auth, nextPath, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) return;

    setLoading(true);
    setError(null);

    try {
      const session = await loginSupport({
        email: trimmedEmail,
        password,
      });
      setAuthSession(session);
      recordOperation({
        tool: "auth",
        title: "Operator Signed In",
        targetId: session.email,
        status: "success",
        summary: session.role
          ? `Authenticated as ${session.email} (${session.role})`
          : `Authenticated as ${session.email}`,
      });
      router.replace(nextPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid credentials";
      setError(msg);
      recordOperation({
        tool: "auth",
        title: "Sign-In Failed",
        targetId: trimmedEmail,
        status: "error",
        summary: msg,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] bg-ops-grid flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md">
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="M12 3v18" />
              <path d="M3 12h9" />
            </svg>
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-sky-50 px-3 py-0.5 text-[11px] font-semibold text-sky-700">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
              Production Support Console
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Sign in to Qube SmartLocker
            </h1>
            <p className="text-sm text-slate-500">
              Enter your support operator credentials to access operations.
            </p>
          </div>
        </div>

        {/* Login Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-[0_8px_30px_rgba(15,23,42,0.05)] flex flex-col gap-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-semibold text-slate-700">
              Operator Authentication
            </span>
            <span className="rounded-md border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
              Static · Bearer Token
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-slate-800">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@qubesmartlocker.com"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-slate-800">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/10"
              required
            />
          </div>

          {error && <ErrorBanner message={error} />}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password}
            className="mt-1 w-full rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? "Signing in…" : "Sign in to Console"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400">
          Qube SmartLocker Internal Operations · Authorized Personnel Only
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f8fb] flex items-center justify-center text-sm text-slate-400">
          Loading sign-in…
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
