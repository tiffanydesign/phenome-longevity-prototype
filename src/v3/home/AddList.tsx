import { createPortal } from "react-dom";
import { Glyph, type GlyphName } from "../ui/glyphs";
import { IconClose } from "../ui/icons";
import type { Size } from "./bento";
import { ADD_GROUPS, readingFor, useSupply, WIDGETS } from "./widgets";
import { useEmpty } from "../demo/empty";

/*
 * Edit widgets, as a sheet over Home. Every card Home can hold, in the sections
 * a member thinks in: Vitals, Body, Activity, Sleep, Food and habits, Services.
 * A card on Home carries a way to take it off, a card not on Home a way to put
 * it on; sizes are changed on Home itself. Changes land on Home behind the
 * sheet as they are made, and the page under it never moves.
 */

const META: Record<string, { glyph: GlyphName; field: string; line: string }> = {
  vitals: { glyph: "heart", field: "heart", line: "Resting heart rate · Ring, overnight" },
  capacity: { glyph: "bolt", field: "capacity", line: "Readiness for the day · Ring" },
  bp: { glyph: "bp", field: "lavender", line: "Band, each morning · or your clinic visit" },
  hrv: { glyph: "heartbeat", field: "vitals", line: "Ring, overnight" },
  spo2: { glyph: "lungs", field: "teal", line: "Ring, overnight · or your clinic visit" },
  resp: { glyph: "breath", field: "breath", line: "Ring, overnight · or your clinic visit" },
  temp: { glyph: "thermo", field: "sand", line: "Ring, against your baseline" },
  twin: { glyph: "body", field: "plain", line: "Your body, visit by visit" },
  bodyfat: { glyph: "figure", field: "periwinkle", line: "Body scale · or your clinic visit" },
  bmi: { glyph: "figure", field: "sage", line: "Body scale · or your clinic visit" },
  visceral: { glyph: "figure", field: "apricot", line: "Body scale · or your clinic visit" },
  activity: { glyph: "flame", field: "activity", line: "Steps by the hour · Band" },
  workouts: { glyph: "dumbbell", field: "rose", line: "Move, exercise and stand" },
  sleep: { glyph: "moon", field: "night", line: "Last night by stage · Ring" },
  food: { glyph: "fork", field: "food", line: "Calories and macros · Your log" },
  habits: { glyph: "check", field: "habit", line: "Today's plan, ticked off" },
  consult: { glyph: "booked", field: "lavender", line: "Book or join a session" },
  games: { glyph: "spark", field: "teal", line: "Memory and focus tests" },
  devices: { glyph: "bell", field: "plain", line: "Battery and sync for each device" },
};

/** A widget's row line: its reading now and where it came from, so the choice shows real numbers. */
function useLine(id: string, fallback?: string): string | undefined {
  const supply = useSupply();
  const empty = useEmpty();
  const def = WIDGETS[id];
  if (!def) return fallback;
  const r = readingFor(def, empty ? "none" : supply, 0, empty);
  if (r.kind === "reading") return `${r.m.value}${r.m.unit ? ` ${r.m.unit}` : ""} · ${r.source}`;
  if (r.kind === "waiting") return `No reading yet · ${r.source.split(" · ")[0]}`;
  return "No device yet";
}

interface Props {
  host: Element;
  slots: { id: string; size: Size }[];
  names: Record<string, string>;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onReset: () => void;
  onClose: () => void;
}

export function WidgetSheet({ host, slots, names, onAdd, onRemove, onReset, onClose }: Props) {
  const onHome = new Map(slots.map((s) => [s.id, s.size]));
  const count = slots.length;
  return createPortal(
    <div className="ws" role="dialog" aria-label="Edit widgets">
      <button className="ws-scrim" aria-label="Close" onClick={onClose} />
      <div className="ws-panel">
        <header>
          <span>
            <h2>Edit widgets</h2>
            <small className="ws-count">{count} on Home</small>
          </span>
          <button aria-label="Close" onClick={onClose}>
            <IconClose />
          </button>
        </header>
        <div className="ws-body">
          {ADD_GROUPS.map((g) => (
            <section key={g.title} className="ws-sec" aria-label={g.title}>
              <h3>{g.title}</h3>
              <div className="ws-list">
                {g.cards.map((id) => (
                  <Row key={id} id={id} name={names[id]} size={onHome.get(id)} last={count <= 1} onAdd={onAdd} onRemove={onRemove} />
                ))}
              </div>
            </section>
          ))}
          <p className="ws-hint">Hold any card on Home to drag it into a new place.</p>
        </div>
        <footer className="ws-foot">
          <button className="ws-reset" onClick={onReset}>
            Reset layout
          </button>
          <button className="ws-done" onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>,
    host,
  );
}

function Row({ id, name, size, last, onAdd, onRemove }: { id: string; name: string; size?: Size; last: boolean; onAdd: (id: string) => void; onRemove: (id: string) => void }) {
  const m = META[id];
  const line = useLine(id, m?.line);
  const on = size !== undefined;
  return (
    <div className="ws-row" data-field={m?.field} data-on={on ? "" : undefined}>
      <span className="ws-mark" aria-hidden>
        <Glyph name={m?.glyph ?? "pulse"} size={19} />
      </span>
      <span className="ws-text">
        <b>{name}</b>
        {line && <small>{line}</small>}
      </span>
      {on ? (
        <button className="ws-act" data-act="remove" aria-label={`Remove ${name}`} disabled={last} onClick={() => onRemove(id)}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <path d="M3 7h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
      ) : (
        <button className="ws-act" data-act="add" aria-label={`Add ${name}`} onClick={() => onAdd(id)}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
            <path d="M7 3v8M3 7h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}
