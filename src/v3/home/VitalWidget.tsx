import type { CSSProperties } from "react";
import { seriesFor, STATUS_LABEL, visitLabels, type Metric } from "../data/metrics";
import { glyphOf, Kind } from "../ui/glyphs";
import { Num } from "../ui/Num";
import { readingFor, useSupply, WIDGETS, type Reading } from "./widgets";
import { useEmpty } from "../demo/empty";
import "./vital-widget.css";

/*
 * A reading added to Home, built like the Today cards beside it: the kind line,
 * one chart of the form the reading is made of, the number at the foot. Under
 * the number, where it came from and when. A wide card is the same card with
 * room for the verdict. With no reading yet or no device, the card keeps its
 * shape and says what will fill it.
 */

type Open = (to: string) => (e: { currentTarget: HTMLElement }) => void;

export function VitalWidget({ id, size, ago, open }: { id: string; size: string; ago: number; open: Open }) {
  const def = WIDGETS[id];
  const supply = useSupply();
  // day one: no device and no visit, so every widget asks for the device that measures it
  const empty = useEmpty();
  const r = readingFor(def, empty ? "none" : supply, ago, empty);
  const wide = size === "w";
  const name = wide ? def.name : def.short ?? def.name;
  return (
    <button className="vw v2-tile" data-field={def.field} data-size={wide ? "w" : "s"} data-state={r.kind} onClick={open(r.to)}>
      {r.kind === "reading" ? <Filled id={id} r={r} name={name} wide={wide} /> : <Empty r={r} name={name} id={id} />}
    </button>
  );
}

function Filled({ id, r, name, wide }: { id: string; r: Extract<Reading, { kind: "reading" }>; name: string; wide: boolean }) {
  const { m } = r;
  const flagged = m.status !== "normal";
  return (
    <>
      <Kind name={glyphOf(m.id)}>{name}</Kind>
      {r.from === "clinic" ? <Visits m={m} /> : <Chart id={id} m={m} />}
      <span className="v2-tile-foot vw-foot">
        <span className="v2-tile-v">
          <b>
            <Num v={m.value} />
          </b>{" "}
          {m.unit}
        </span>
        <span className="vw-src">
          {flagged && <em className="vw-flag">{STATUS_LABEL[m.status]}</em>}
          {wide && !flagged && <span className="vw-verdict">{m.delta}</span>}
          <span>{r.source}</span>
        </span>
      </span>
    </>
  );
}

function Empty({ r, name, id }: { r: Exclude<Reading, { kind: "reading" }>; name: string; id: string }) {
  const glyph = glyphOf(WIDGETS[id].daily ?? WIDGETS[id].clinic ?? id);
  const none = r.kind === "nodevice";
  return (
    <>
      <Kind name={glyph}>{name}</Kind>
      {none ? (
        <span className="gl vw-add-wrap" aria-hidden>
          <span className="vw-add">Add a device</span>
        </span>
      ) : (
        <span className="gl" aria-hidden>
          <span className="vw-wait-plot" />
          <DayAxis />
        </span>
      )}
      <span className="v2-tile-foot vw-foot">
        <span className="v2-tile-v">{none ? <b className="vw-none">No device yet</b> : <b className="vw-dash" aria-label="No reading yet">– –</b>}</span>
        <span className="vw-src">
          <span>{r.line}</span>
        </span>
      </span>
    </>
  );
}

/* ---------- the charts ---------- */

/** A small seeded generator, so a widget draws the same week on every open. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const pct = (v: number) => `${Math.max(0, Math.min(100, v))}%`;
const LETTER = ["S", "M", "T", "W", "T", "F", "S"];

/** The last seven days by initial, today last and in full ink. */
function DayAxis() {
  const today = new Date().getDay();
  return (
    <span className="gl-axis vw-axis" aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <i key={i} data-today={i === 6 ? "" : undefined}>
          {LETTER[(today - 6 + i + 7) % 7]}
        </i>
      ))}
    </span>
  );
}

/** Each widget's chart, chosen by what the reading is made of. */
function Chart({ id, m }: { id: string; m: Metric }) {
  const week = seriesFor(m, "W");
  if (id === "bp") return <RangeWeek lows={week.map((v) => v * 0.635)} highs={week} lo={55} hi={140} band={m.band} label="Systolic and diastolic, each day this week" />;
  if (id === "spo2") {
    const r = rng("spo2w");
    return <RangeWeek lows={week.map((v) => v - 1.5 - r() * 2)} highs={week.map((v) => Math.min(100, v + 0.6 + r()))} lo={90} hi={100.5} band={[95, 100]} label="Lowest and highest oxygen each night this week" narrow />;
  }
  if (id === "temp") return <SignedWeek m={m} week={week} />;
  if (id === "bodyfat") return <DotsWeek m={m} week={week} />;
  if (id === "bmi") return <RangeScale m={m} />;
  if (id === "visceral") return <Segments m={m} />;
  return <BarsWeek m={m} week={week} />;
}

/** A bar a night, today in full colour: HRV, breathing rate. */
function BarsWeek({ m, week }: { m: Metric; week: number[] }) {
  const lo = Math.min(...week) * 0.7;
  const hi = Math.max(...week);
  return (
    <span className="gl" role="img" aria-label={`${m.label}, each night this week`}>
      <span className="vw-bars">
        {week.map((v, i) => (
          <i key={i} data-today={i === 6 ? "" : undefined} style={{ height: pct(((v - lo) / (hi - lo || 1)) * 100) }} />
        ))}
      </span>
      <DayAxis />
    </span>
  );
}

/** A range a day, low to high, between the healthy band's floor and ceiling: blood pressure, blood oxygen. */
function RangeWeek({ lows, highs, lo, hi, band, label, narrow }: { lows: number[]; highs: number[]; lo: number; hi: number; band?: [number, number]; label: string; narrow?: boolean }) {
  const y = (v: number) => ((v - lo) / (hi - lo)) * 100;
  return (
    <span className="gl" role="img" aria-label={label}>
      <span className="vw-plot">
        {band && <i className="vw-bandline" style={{ bottom: pct(y(band[1])) }} />}
        {band && <i className="vw-bandline" style={{ bottom: pct(y(band[0])) }} />}
        {highs.map((h, i) => (
          <i
            key={i}
            className="vw-cap"
            data-narrow={narrow ? "" : undefined}
            data-today={i === 6 ? "" : undefined}
            style={{ "--x": i, bottom: pct(y(lows[i])), height: pct(y(h) - y(lows[i])) } as CSSProperties}
          />
        ))}
      </span>
      <DayAxis />
    </span>
  );
}

/** Above or below the member's own baseline, a bar a night from the midline: skin temperature. */
function SignedWeek({ m, week }: { m: Metric; week: number[] }) {
  // scaled to the week's own largest swing, so small nightly shifts still read
  const span = Math.max(0.15, ...week.map(Math.abs)) * 1.1;
  return (
    <span className="gl" role="img" aria-label={`${m.label} against your baseline, each night this week`}>
      <span className="vw-signed">
        <i className="vw-mid" />
        {week.map((v, i) => (
          <i
            key={i}
            className="vw-sbar"
            data-today={i === 6 ? "" : undefined}
            data-down={v < 0 ? "" : undefined}
            style={{ "--x": i, height: pct(Math.max(6, (Math.abs(v) / span) * 50)) } as CSSProperties}
          />
        ))}
      </span>
      <DayAxis />
    </span>
  );
}

/** A dot a weigh-in, joined, today's filled: body fat. */
function DotsWeek({ m, week }: { m: Metric; week: number[] }) {
  const lo = Math.min(...week) - 0.3;
  const hi = Math.max(...week) + 0.3;
  const pts = week.map((v, i) => [(i + 0.5) * (100 / 7), 100 - ((v - lo) / (hi - lo)) * 100]);
  return (
    <span className="gl" role="img" aria-label={`${m.label}, each weigh-in this week`}>
      <span className="vw-plot vw-plot-line">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="vw-dots">
          {pts.map(([x, y], i) => (
            <i key={i} className="vw-dot" data-today={i === 6 ? "" : undefined} style={{ left: `${x}%`, top: `${y}%` }} />
          ))}
        </span>
      </span>
      <DayAxis />
    </span>
  );
}

const BMI_LO = 15;
const BMI_HI = 35;
const bmiAt = (v: number) => ((v - BMI_LO) / (BMI_HI - BMI_LO)) * 100;

/** Where the number sits on the range it is judged by: BMI against under, healthy, over. */
function RangeScale({ m }: { m: Metric }) {
  const v = parseFloat(m.value);
  const cuts = [18.5, 25, 30];
  const edges = [BMI_LO, ...cuts, BMI_HI];
  return (
    <span className="gl vw-scale" role="img" aria-label={`${m.value} on the range: under 18.5, healthy to 25, over to 30`}>
      <span className="vw-scale-track">
        {edges.slice(1).map((to, i) => (
          <i key={to} data-ok={i === 1 ? "" : undefined} style={{ width: `${bmiAt(to) - bmiAt(edges[i])}%` }} />
        ))}
        <b className="vw-scale-pin" style={{ left: pct(bmiAt(v)) }} />
      </span>
      <span className="vw-scale-axis" aria-hidden>
        {cuts.map((c) => (
          <i key={c} style={{ left: pct(bmiAt(c)) }}>
            {c}
          </i>
        ))}
      </span>
    </span>
  );
}

/** A rating out of twelve, healthy to nine: visceral fat as filled steps. */
function Segments({ m }: { m: Metric }) {
  const v = Math.round(parseFloat(m.value));
  return (
    <span className="gl vw-steps" role="img" aria-label={`Rating ${v}, healthy from 1 to 9`}>
      <span className="vw-steps-row">
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} data-on={i < v ? "" : undefined} data-high={i >= 9 ? "" : undefined} />
        ))}
      </span>
      <span className="gl-axis vw-steps-axis" aria-hidden>
        <i>Healthy 1–9</i>
        <i>12</i>
      </span>
    </span>
  );
}

/** A clinic reading: a bar a visit, the latest in full colour, its months under it. */
function Visits({ m }: { m: Metric }) {
  const pts = (m.scans ?? []).filter(Number.isFinite);
  const lo = Math.min(...pts) * 0.8;
  const hi = Math.max(...pts);
  const labels = visitLabels().map((d) => d.split(" ")[1] ?? d);
  return (
    <span className="gl" role="img" aria-label={`${m.label} at each clinic visit`}>
      <span className="vw-bars vw-bars-visits">
        {pts.map((v, i) => (
          <i key={i} data-today={i === pts.length - 1 ? "" : undefined} style={{ height: pct(((v - lo) / (hi - lo || 1)) * 100) }} />
        ))}
      </span>
      <span className="gl-axis vw-axis" aria-hidden>
        {labels.map((l, i) => (
          <i key={i} data-today={i === labels.length - 1 ? "" : undefined}>
            {l}
          </i>
        ))}
      </span>
    </span>
  );
}
