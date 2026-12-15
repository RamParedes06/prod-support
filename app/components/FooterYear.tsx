"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export default function FooterYear() {
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => null
  );
  return <>{year ?? ""}</>;
}
