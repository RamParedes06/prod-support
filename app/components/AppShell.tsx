"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSupport, type OperationTool } from "./SupportProvider";
import FooterYear from "./FooterYear";

interface NavItem {
  href: string;
  label: string;
  shortDesc: string;
  section: "overview" | "operations";
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Command Center",
    shortDesc: "Overview & live locker inspector",
    section: "overview",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    href: "/support/status",
    label: "Transaction Status",
    shortDesc: "Update READY_FOR_PICKUP / COMPLETED",
    section: "operations",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
        <path d="M16 16h5v5" />
      </svg>
    ),
  },
  {
    href: "/support/doors",
    label: "Door Assignment",
    shortDesc: "Bind locker doors to a transaction",
    section: "operations",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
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
    label: "Door Status",
    shortDesc: "Set available, occupied, or penciled",
    section: "operations",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 20V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v14" />
        <path d="M2 20h20" />
        <path d="M14 12v.01" />
      </svg>
    ),
  },
  {
    href: "/support/payment",
    label: "Payment & Reference",
    shortDesc: "Attach paymentId or narwhalId",
    section: "operations",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <line x1="2" x2="22" y1="10" y2="10" />
      </svg>
    ),
  },
  {
    href: "/support/wash",
    label: "Wash Support",
    shortDesc: "Update merchant, load & order pricing",
    section: "operations",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <circle cx="12" cy="14" r="3" />
      </svg>
    ),
  },
];

const TOOL_LABELS: Record<OperationTool, { label: string; color: string }> = {
  status: { label: "Status", color: "bg-sky-50 text-sky-700 border-sky-200/80" },
  doors: { label: "Door Assign", color: "bg-emerald-50 text-emerald-700 border-emerald-200/80" },
  "door-status": { label: "Door Status", color: "bg-amber-50 text-amber-700 border-amber-200/80" },
  payment: { label: "Payment", color: "bg-violet-50 text-violet-700 border-violet-200/80" },
  wash: { label: "Wash", color: "bg-cyan-50 text-cyan-700 border-cyan-200/80" },
  lookup: { label: "Inspect", color: "bg-slate-100 text-slate-700 border-slate-200/80" },
  auth: { label: "Auth", color: "bg-indigo-50 text-indigo-700 border-indigo-200/80" },
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    auth,
    authHydrated,
    logout,
    logs,
    recentIds,
    commandOpen,
    setCommandOpen,
    activityOpen,
    setActivityOpen,
    clearLogs,
  } = useSupport();

  const isLoginRoute = pathname === "/login";

  useEffect(() => {
    if (authHydrated && !auth && !isLoginRoute) {
      const target = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${target}`);
    }
  }, [authHydrated, auth, isLoginRoute, pathname, router]);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [query, setQuery] = useState("");

  const currentNav = useMemo(
    () =>
      NAV_ITEMS.find((item) =>
        item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
      ) ?? NAV_ITEMS[0],
    [pathname]
  );

  const apiHost = useMemo(() => {
    const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (!raw) return "Same-origin proxy";
    try {
      return new URL(raw).host;
    } catch {
      return raw;
    }
  }, []);

  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        n.shortDesc.toLowerCase().includes(q) ||
        n.href.toLowerCase().includes(q)
    );
  }, [query]);

  function navigateTo(href: string) {
    setCommandOpen(false);
    setMobileNavOpen(false);
    setQuery("");
    router.push(href);
  }

  function handleSignOut() {
    logout();
    setMobileNavOpen(false);
    router.replace("/login");
  }

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (!authHydrated || !auth) {
    return (
      <>
        <div className="min-h-screen bg-[#f6f8fb] flex items-center justify-center text-sm text-slate-400">
          Verifying session…
        </div>
        <div className="hidden" aria-hidden="true">
          {children}
        </div>
      </>
    );
  }

  const trimmedQuery = query.trim();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="flex flex-col gap-6 p-4">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-xs">
            <svg
              className="h-4.5 w-4.5"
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
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold tracking-tight text-slate-900 truncate">
                Qube SmartLocker
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              Production Support Console
            </span>
          </div>
        </Link>

        {/* Overview nav */}
        <div className="flex flex-col gap-1">
          <span className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Overview
          </span>
          {NAV_ITEMS.filter((i) => i.section === "overview").map((item) => {
            const active = pathname === "/";
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-sky-50/90 text-sky-700 shadow-[inset_0_0_0_1px_rgba(14,165,233,0.18)]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span
                  className={
                    active ? "text-sky-600" : "text-slate-400 group-hover:text-slate-600"
                  }
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Operations nav */}
        <div className="flex flex-col gap-1">
          <span className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Support Operations
          </span>
          {NAV_ITEMS.filter((i) => i.section === "operations").map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-sky-50/90 text-sky-700 shadow-[inset_0_0_0_1px_rgba(14,165,233,0.18)]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span
                  className={
                    active ? "text-sky-600" : "text-slate-400 group-hover:text-slate-600"
                  }
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Sidebar footer */}
      <div className="flex flex-col gap-3 border-t border-slate-100 p-4">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-700 truncate">
              {auth.name || auth.email}
            </span>
            {auth.role && (
              <span className="rounded bg-sky-50 border border-sky-200/80 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                {auth.role}
              </span>
            )}
          </div>
          {auth.name && (
            <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
              {auth.email}
            </p>
          )}
          <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {apiHost}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-[11px] font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
        <div className="px-1 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Qube Ops</span>
          <span>
            © <FooterYear />
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f6f8fb] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 bg-white sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-slate-200/80 bg-white/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Support</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-800 truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-500 hover:bg-white hover:border-slate-300 hover:text-slate-700 transition-colors cursor-pointer"
            >
              <svg className="h-3.5 w-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <span className="hidden sm:inline">Quick jump or paste ID…</span>
              <span className="sm:hidden">Search</span>
              <kbd className="hidden md:inline-flex items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400">
                ⌘K
              </kbd>
            </button>

            {/* Activity Log Drawer Trigger */}
            <button
              type="button"
              onClick={() => setActivityOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <svg className="h-3.5 w-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 8v4l3 3" />
                <circle cx="12" cy="12" r="10" />
              </svg>
              <span className="hidden sm:inline">Activity</span>
              <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-slate-100 px-1.5 font-mono text-[10px] font-semibold text-slate-700">
                {logs.length}
              </span>
            </button>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 bg-ops-grid">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</div>
        </main>
      </div>

      {/* ── Command Palette Modal (⌘K) ────────────────────────────────────── */}
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
            onClick={() => setCommandOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
              <svg className="h-4 w-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a tool, or paste a Transaction / Locker / Door ID…"
                className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded-md border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2 ops-scroll">
              {trimmedQuery && (
                <div className="mb-2">
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Launch tool with &ldquo;{trimmedQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(`/support/status?txId=${encodeURIComponent(trimmedQuery)}`)
                    }
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-sky-50/70 transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-slate-800">
                      Change Transaction Status
                    </span>
                    <span className="font-mono text-xs text-sky-600">txId={trimmedQuery}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(`/support/doors?txId=${encodeURIComponent(trimmedQuery)}`)
                    }
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-emerald-50/70 transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-slate-800">
                      Assign Doors to Transaction
                    </span>
                    <span className="font-mono text-xs text-emerald-600">
                      txId={trimmedQuery}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(`/support/payment?txId=${encodeURIComponent(trimmedQuery)}`)
                    }
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-violet-50/70 transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-slate-800">
                      Attach Payment / Reference
                    </span>
                    <span className="font-mono text-xs text-violet-600">
                      txId={trimmedQuery}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(`/support/wash?txId=${encodeURIComponent(trimmedQuery)}`)
                    }
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-cyan-50/70 transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-slate-800">
                      Update Wash Details
                    </span>
                    <span className="font-mono text-xs text-cyan-600">
                      txId={trimmedQuery}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(
                        `/support/door-status?doorId=${encodeURIComponent(trimmedQuery)}`
                      )
                    }
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-amber-50/70 transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-slate-800">Update Door Status</span>
                    <span className="font-mono text-xs text-amber-600">
                      doorId={trimmedQuery}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(`/?lockerId=${encodeURIComponent(trimmedQuery)}`)
                    }
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-slate-800">
                      Inspect Locker Bay Doors
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      lockerId={trimmedQuery}
                    </span>
                  </button>
                </div>
              )}

              <div>
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Navigation
                </p>
                {filteredNav.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navigateTo(item.href)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-slate-400">{item.icon}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-400 truncate">{item.shortDesc}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">{item.href}</span>
                  </button>
                ))}
              </div>

              {(recentIds.transactions.length > 0 || recentIds.lockers.length > 0) && (
                <div className="mt-2 border-t border-slate-100 pt-2 px-3 pb-2">
                  <p className="py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Recent IDs
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {recentIds.transactions.map((id) => (
                      <button
                        key={`tx-${id}`}
                        type="button"
                        onClick={() => setQuery(id)}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600 hover:bg-white hover:border-sky-300 cursor-pointer"
                      >
                        tx: {id}
                      </button>
                    ))}
                    {recentIds.lockers.map((id) => (
                      <button
                        key={`lk-${id}`}
                        type="button"
                        onClick={() => setQuery(id)}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600 hover:bg-white hover:border-emerald-300 cursor-pointer"
                      >
                        locker: {id}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Session Activity Drawer ───────────────────────────────────────── */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setActivityOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Session Activity</h2>
                <p className="text-xs text-slate-400">
                  Recent operations executed from this browser
                </p>
              </div>
              <div className="flex items-center gap-2">
                {logs.length > 0 && (
                  <button
                    type="button"
                    onClick={clearLogs}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActivityOpen(false)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 ops-scroll">
              {logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-16 px-4">
                  <div className="h-10 w-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 8v4l3 3" />
                      <circle cx="12" cy="12" r="10" />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-slate-700">No operations yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Every status change, door assignment, or payment update you run will appear here.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {logs.map((entry) => {
                    const toolMeta = TOOL_LABELS[entry.tool];
                    return (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${toolMeta.color}`}
                          >
                            {toolMeta.label}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              entry.status === "success" ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                          <p className="text-xs font-semibold text-slate-800">{entry.title}</p>
                        </div>
                        <p className="font-mono text-[11px] text-slate-500 truncate">
                          Target: {entry.targetId}
                        </p>
                        <p className="text-xs text-slate-600 break-words">{entry.summary}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
