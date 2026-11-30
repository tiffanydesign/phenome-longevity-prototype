import { useSyncExternalStore } from "react";
import { metricOn, SOURCE_LABEL, type Field, type Metric } from "../data/metrics";
import { stampOf } from "./CardGlyph";

/*
 * The readings a member can add to Home in edit mode. Each one names the device
 * that measures it every day and, where the clinic also takes it, the clinic
 * reading to fall back on. A widget shows the freshest of the two and always
 * says where the number came from and when.
 */

export type Device = "ring" | "band" | "scale";

export interface WidgetDef {
  id: string;
  name: string;
  /** a shorter name for the small card, where the long one would be cut */
  short?: string;
  device: Device;
  /** the device's own reading, a row in data/metrics */
  daily?: string;
  /** the same reading from the clinic visit */
  clinic?: string;
  /** card colour, unique among Home's cards */
  field: Field;
  /** said while the device is paired but has not measured yet */
  waiting: string;
}

export const WIDGETS: Record<string, WidgetDef> = {
  bp: { id: "bp", name: "Blood pressure", short: "BP", device: "band", daily: "bpd", clinic: "bp", field: "lavender", waiting: "Wear your band to take one" },
  hrv: { id: "hrv", name: "HRV", device: "ring", daily: "hrv", field: "vitals", waiting: "Measured while you sleep" },
  spo2: { id: "spo2", name: "Blood oxygen", device: "ring", daily: "spo2d", clinic: "spo2", field: "teal", waiting: "Measured while you sleep" },
  resp: { id: "resp", name: "Breathing rate", device: "ring", daily: "respd", clinic: "resp", field: "breath", waiting: "Measured while you sleep" },
  temp: { id: "temp", name: "Skin temperature", short: "Skin temp", device: "ring", daily: "temp", field: "sand", waiting: "Needs three nights to set your baseline" },
  bodyfat: { id: "bodyfat", name: "Body fat", device: "scale", daily: "bodyfatd", clinic: "bodyfat", field: "periwinkle", waiting: "Step on your scale barefoot" },
  bmi: { id: "bmi", name: "BMI", device: "scale", daily: "bmid", clinic: "bmi", field: "sage", waiting: "Step on your scale to work it out" },
  visceral: { id: "visceral", name: "Visceral fat", device: "scale", daily: "viscerald", clinic: "visceral", field: "apricot", waiting: "Step on your scale barefoot" },
};

const DEVICE_NAME: Record<Device, string> = { ring: "ring", band: "band", scale: "body scale" };

/* ---------- the review panel's switch: readings, nothing yet, or no device ---------- */

export type Supply = "live" | "waiting" | "none";
export const SUPPLIES: Supply[] = ["live", "waiting", "none"];
const KEY = "phenome.v3.demo.supply";

function read(): Supply {
  try {
    const v = localStorage.getItem(KEY) as Supply | null;
    return v && SUPPLIES.includes(v) ? v : "live";
  } catch {
    return "live";
  }
}

let supply: Supply = read();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setSupply(next: Supply) {
  supply = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // kept for this visit only
  }
  listeners.forEach((l) => l());
}

export const useSupply = () => useSyncExternalStore(subscribe, () => supply);

/* ---------- what a widget shows ---------- */

export type Reading =
  | { kind: "reading"; m: Metric; from: "device" | "clinic"; source: string; to: string }
  | { kind: "waiting"; line: string; source: string; to: string }
  | { kind: "nodevice"; line: string; to: string };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Ring · Today 06:58", "Band · This morning", "Clinic visit · 1 Aug 2026". */
function sourceOf(m: Metric, ago: number): string {
  const label = SOURCE_LABEL[m.source];
  if (m.source === "clinic") return `${label} · ${m.when}`;
  if (ago > 0) return `${label} · ${ago === 1 ? "Yesterday" : `${ago} days ago`}`;
  const stamp = stampOf(m);
  return `${label} · ${stamp ? `Today ${stamp}` : cap(m.when)}`;
}

/**
 * The freshest reading there is. The device's daily number comes first; with no
 * device, the clinic visit's, where the clinic takes it. With neither, the widget
 * says what would measure it.
 */
export function readingFor(def: WidgetDef, s: Supply, ago: number, noVisit = false): Reading {
  const add = "/v3/add-device?next=/v3/home";
  if (s === "waiting") {
    return { kind: "waiting", line: def.waiting, source: `${cap(DEVICE_NAME[def.device])} · No reading yet`, to: def.daily ? `/v3/metric/${def.daily}` : `/v3/metric/${def.clinic}` };
  }
  if (s === "live" && def.daily) {
    const m = metricOn(def.daily, ago);
    return { kind: "reading", m, from: "device", source: sourceOf(m, ago), to: `/v3/metric/${def.daily}` };
  }
  if (def.clinic && !noVisit) {
    const m = metricOn(def.clinic, 0);
    return { kind: "reading", m, from: "clinic", source: sourceOf(m, 0), to: `/v3/metric/${def.clinic}` };
  }
  return { kind: "nodevice", line: `Pair a ${DEVICE_NAME[def.device]} to measure it`, to: add };
}

/* ---------- the add list's sections ---------- */

/** Every card Home can hold, in the sections the add list shows them under. */
export const ADD_GROUPS: { title: string; cards: string[] }[] = [
  { title: "Vitals", cards: ["vitals", "capacity", "bp", "hrv", "spo2", "resp", "temp"] },
  { title: "Body", cards: ["twin", "bodyfat", "bmi", "visceral"] },
  { title: "Activity", cards: ["activity", "workouts"] },
  { title: "Sleep", cards: ["sleep"] },
  { title: "Food and habits", cards: ["food", "habits"] },
  { title: "Services", cards: ["consult", "games", "devices"] },
];
