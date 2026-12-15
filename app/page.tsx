import { Suspense } from "react";
import CommandCenterClient from "./components/CommandCenterClient";

export default function DashboardHome() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-400">
          Loading Support Command Center…
        </div>
      }
    >
      <CommandCenterClient />
    </Suspense>
  );
}
