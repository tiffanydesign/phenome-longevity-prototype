import { useSyncExternalStore } from "react";

/*
 * The review panel's "No data" switch: the app as a member sees it on day one,
 * before a clinic visit, a paired device or a single log. Screens that read the
 * member's record ask `useEmpty()` and show what will fill them instead.
 */
const KEY = "phenome.v3.demo.empty";

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

let empty = read();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setEmpty(next: boolean) {
  empty = next;
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    // kept for this visit only
  }
  listeners.forEach((l) => l());
}

export const isEmpty = () => empty;
export const useEmpty = () => useSyncExternalStore(subscribe, () => empty);
