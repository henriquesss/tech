"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const currentYear = () => new Date().getFullYear();

/**
 * Pages are built ahead of time, so the year in the HTML is the build's. The
 * browser corrects it, or it would be out of date from January to the next deploy.
 */
export function CurrentYear({ builtIn }: { builtIn: number }) {
  return useSyncExternalStore(subscribe, currentYear, () => builtIn);
}
