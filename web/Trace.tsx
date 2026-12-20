import { EventMap } from "./EventMap";
import {
  Maximize2,
  Minimize2,
  Bookmark,
  Download,
  FoldHorizontal,
} from "lucide-react";
import { useState } from "react";
import {
  firstDifference,
  minimize,
  type Checkpoint,
  report,
} from "../src/decision";
import { type Scenario, type Settings, type Step } from "../src/model";
import { labels, descriptor } from "../src/profiles";
export function Trace({
  a,
  b,
  c,
  s,
  point,
  seek,
  save,
  focus,
  toggle,
}: {
  a: Step[];
  b: Step[];
  c: Scenario;
  s: Settings;
  point: Checkpoint;
  seek: (n: number) => void;
  save: () => void;
  focus: boolean;
  toggle: () => void;
}) {
  const [show, expand] = useState(false);
  const { event, baseline, mask, fork } = point;
  const difference = (firstDifference(a, b) ?? 0) - 1;
  const lanes = [a, b];
  const targets = lanes.flatMap((lane, j) =>
    lane.flatMap((x, i) =>
      x.fail !== undefined && lane.findIndex((y) => y.fail === x.fail) === i
        ? [{ lane: j, id: x.fail, event: i }]
        : [],
    ),
  );
  const [selected, select] = useState(0);
  const t = targets[selected] ?? targets[0];
  const reduced =
    show && t
      ? minimize(
          s,
          c,
          t.lane ? mask : baseline,
          t.id,
          t.lane ? fork : 0,
          baseline,
        )
      : null;
  return (
    <div className="branchView">
      <div className="branchActions">
        <button onClick={toggle}>
          {focus ? <Minimize2 /> : <Maximize2 />}
          {focus ? "Exit focus" : "Focus replay"}
        </button>
        <button onClick={save}>
          <Bookmark />
          Save case
        </button>
        <button
          onClick={() => {
            const blob = new Blob([JSON.stringify(report(s, point), null, 2)], {
              type: "application/json",
            });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download =
              "FlowProof-" + descriptor(s).prefix + "-" + c.id + ".json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 5000);
          }}
        >
          <Download />
          Export evidence
        </button>
        <button disabled={!t} className="outline" onClick={() => expand(!show)}>
          <FoldHorizontal />
          {show ? "Close reduction" : "Minimize failure"}
        </button>
      </div>
      <EventMap
        lanes={lanes}
        event={event}
        difference={difference}
        seek={seek}
      />
      {show && t && reduced && (
        <div className="reduction">
          <label>
            Violation to reproduce
            <select
              value={targets.indexOf(t)}
              onChange={(e) => select(+e.target.value)}
            >
              {targets.map((v, i) => (
                <option value={i} key={i}>
                  {v.lane ? "Candidate" : "Baseline"} · {labels(s)[v.id]}
                </option>
              ))}
            </select>
          </label>
          <h3>
            {lanes[t.lane].length} → {reduced.steps.length} events · failure
            reproduced
          </h3>
          <p>
            Smallest delivery count that reproduces this violation is{" "}
            {reduced.deliveries}. Replayed {reduced.attempts} variants with the
            same route, roles and policy. Stopped at the violation.
          </p>
          <ol>
            {reduced.steps.map((step, i) => (
              <li key={i}>{step.title}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
