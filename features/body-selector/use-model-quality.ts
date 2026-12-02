"use client";
import { useSyncExternalStore } from "react";
import { selectAutoQuality } from "./anatomy-state";
function subscribe(callback: () => void) {
  const mobile = window.matchMedia("(max-width: 700px)"),
    tablet = window.matchMedia("(max-width: 1100px)");
  mobile.addEventListener("change", callback);
  tablet.addEventListener("change", callback);
  return () => {
    mobile.removeEventListener("change", callback);
    tablet.removeEventListener("change", callback);
  };
}
function snapshot() {
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return selectAutoQuality({
    width: window.innerWidth,
    saveData: device.connection?.saveData,
    deviceMemory: device.deviceMemory,
  });
}
export function useModelQuality() {
  return useSyncExternalStore(subscribe, snapshot, () => "low" as const);
}
