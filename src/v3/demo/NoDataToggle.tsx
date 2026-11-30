import { Toggle } from "@/components/DevPanel";
import { setEmpty, useEmpty } from "./empty";

/** Day one: the whole app before a clinic visit, a paired device or a single log. */
export function NoDataToggle() {
  const empty = useEmpty();
  return (
    <>
      <Toggle label="App data" value={empty ? "none" : "data"} options={["data", "none"]} labels={{ data: "With data", none: "No data" }} onChange={(v) => setEmpty(v === "none")} />
      {empty && <p className="dp-note">A new member on day one: no visit, no devices, no logs. Home, the tabs, Twin, Omics, Clinic visits and every reading page show what will fill them.</p>}
    </>
  );
}
