import { useState } from "react";
import {
  firstDifference,
  eventState,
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
  const n = Math.max(a.length, b.length);
  const x = (i: number) => 26 + (648 * i) / Math.max(n - 1, 1);
  const y = (i: number, lane: number) =>
    difference < 0 || i < difference ? 41 : lane ? 65 : 17;
  const short = n > 34;
  return (
    <div className="branchView">
      <div className="branchActions">
        <button onClick={toggle}>
          {focus ? "Exit focus" : "Focus replay"}
        </button>
        <button onClick={save}>Save case</button>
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
          Export evidence
        </button>
        <button disabled={!t} className="outline" onClick={() => expand(!show)}>
          {show ? "Close reduction" : "Minimize failure"}
        </button>
      </div>
      <svg
        viewBox="0 0 700 82"
        role="img"
        aria-label="Branching event paths. Select a point or use arrow keys to step."
      >
        <path
          d={"M" + x(event) + " 2v78"}
          stroke="#6252dc"
          strokeDasharray="3 3"
        />
        {lanes.map((lane, j) => (
          <g key={j}>
            <polyline
              fill="none"
              stroke={j ? "#007d71" : "#7263d6"}
              strokeWidth="2.6"
              points={lane.map((_, i) => x(i) + "," + y(i, j)).join(" ")}
            />
            {lane.map((v, i) => (
              <g key={i} onClick={() => seek(i)} style={{ cursor: "pointer" }}>
                <title>
                  {(j ? "Candidate" : "Baseline") +
                    " · " +
                    (i + 1) +
                    " · " +
                    v.title}
                </title>
                <circle
                  cx={x(i)}
                  cy={y(i, j)}
                  r={event === i ? 10 : short ? 3 : 6}
                  fill={
                    v.fail !== undefined
                      ? "#c33745"
                      : i <= event
                        ? j
                          ? "#007d71"
                          : "#7263d6"
                        : "#b9bed2"
                  }
                  stroke="white"
                  strokeWidth="1.5"
                />
                {(!short || event === i) && (
                  <circle cx={x(i)} cy={y(i, j)} r="14" fill="transparent" />
                )}
              </g>
            ))}
          </g>
        ))}
      </svg>
      <div className="states">
        {lanes.map((lane, i) => (
          <div key={i}>
            <b>{i ? "Candidate" : "Baseline"}</b> {eventState(lane, event)}
          </div>
        ))}
      </div>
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
