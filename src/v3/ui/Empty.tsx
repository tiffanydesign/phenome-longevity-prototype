import type { ReactNode } from "react";
import { useParams } from "react-router-dom";
import { metric, type Metric } from "../data/metrics";
import { useEmpty } from "../demo/empty";
import { TwinHero } from "../twin/TwinHero";
import { Glyph, glyphOf } from "./glyphs";
import { BackBar, BrandBar, HeadBlur, useGo, V2Screen } from "./shell";
import "./empty.css";

/*
 * Day one, before any data. Each empty screen answers three things in order:
 * what will be here, what fills it, and the one step that starts it. One primary
 * action, at most one quiet second; nothing pretends to be a reading.
 */

export interface Step {
  label: string;
  to: string;
}

export function EmptyState({ mark, title, line, action, second, field }: { mark?: ReactNode; title: string; line: string; action?: Step; second?: Step; field?: string }) {
  const go = useGo();
  return (
    <section className="em" data-field={field}>
      {mark && (
        <span className="em-mark" aria-hidden>
          {mark}
        </span>
      )}
      <h2 className="em-t">{title}</h2>
      <p className="em-s">{line}</p>
      {(action || second) && (
        <span className="em-acts">
          {action && (
            <button className="em-go" onClick={(e) => go(action.to, { from: e.currentTarget })}>
              {action.label}
            </button>
          )}
          {second && (
            <button className="em-second" onClick={(e) => go(second.to, { from: e.currentTarget })}>
              {second.label}
            </button>
          )}
        </span>
      )}
    </section>
  );
}

export const BOOK: Step = { label: "Book your first visit", to: "/v3/booking" };
export const ADD_DEVICE: Step = { label: "Add a device", to: "/v3/add-device" };

/** What fills a reading, said by where it comes from. */
export function fillFor(m: Metric): { line: string; action: Step; second?: Step } {
  if (m.source === "ring") return { line: "Your ring measures this while you wear it, most of it overnight. The first reading lands the morning after you pair it.", action: ADD_DEVICE };
  if (m.source === "band") return { line: "Your band measures this through the day. Pair it and the first reading arrives within the hour.", action: ADD_DEVICE };
  if (m.source === "scale") return { line: "Your body scale takes this each time you step on it barefoot.", action: ADD_DEVICE, second: BOOK };
  if (m.source === "log") return { line: "This fills in as you log your day.", action: m.tab === "food" ? { label: "Log a meal", to: "/v3/food/add" } : { label: "Plan your habits", to: "/v3/habits" } };
  return { line: "Your clinic takes this at your visit. It shows here once your results are in, and each visit after adds to the trend.", action: BOOK };
}

/** The twin before the first visit: the figure as a faint outline of what will be built, then the way in. */
function TwinEmpty() {
  return (
    <V2Screen nav={false}>
      <div className="em-bar">
        <BackBar />
      </div>
      <div className="em-screen em-twin">
        <span className="em-twin-fig" aria-hidden>
          <TwinHero readouts={false} blank />
        </span>
        <EmptyState
          title="Your twin starts at your first visit"
          line="We build it from your body scan, bloods and vitals at the clinic. Every visit after that updates it, and your devices keep it current between visits."
          action={BOOK}
        />
      </div>
    </V2Screen>
  );
}

function OmicsEmpty() {
  return (
    <V2Screen>
      <div className="v2-head om-head">
        <HeadBlur />
        <BrandBar />
      </div>
      <div className="em-screen em-top">
        <h1 className="em-h1">Omics</h1>
        <EmptyState
          mark={<Glyph name="dna" size={26} />}
          field="omics"
          title="No results yet"
          line="Your gut, genes, skin and more, read from home kits and your clinic visit. Each report lands here as the lab finishes it."
          action={{ label: "Browse home kits", to: "/v3/store" }}
          second={BOOK}
        />
      </div>
    </V2Screen>
  );
}

function VisitsEmpty() {
  return (
    <V2Screen nav={false}>
      <div className="em-bar">
        <BackBar title="Clinic visits" />
      </div>
      <div className="em-screen">
        <EmptyState
          mark={<Glyph name="booked" size={26} />}
          field="lavender"
          title="No visits yet"
          line="At your first visit the clinic takes your vitals, bloods and a body scan. Each visit after sits beside the last, so you can see what changed."
          action={BOOK}
        />
      </div>
    </V2Screen>
  );
}

function MetricEmpty() {
  const { id = "" } = useParams();
  const m = metric(id);
  const fill = fillFor(m);
  return (
    <V2Screen nav={false}>
      <div className="em-bar">
        <BackBar title={m.label} />
      </div>
      <div className="em-screen">
        <EmptyState mark={<Glyph name={glyphOf(m.id)} size={26} />} field={m.field} title="No reading yet" line={fill.line} action={fill.action} second={fill.second} />
      </div>
    </V2Screen>
  );
}

const SCREENS = { twin: TwinEmpty, omics: OmicsEmpty, visits: VisitsEmpty, metric: MetricEmpty };

/** A screen that reads the member's record: with "No data" on, its day-one state takes its place. */
export function EmptyGate({ kind, children }: { kind: keyof typeof SCREENS; children: ReactNode }) {
  const empty = useEmpty();
  if (!empty) return <>{children}</>;
  const Screen = SCREENS[kind];
  return <Screen />;
}
