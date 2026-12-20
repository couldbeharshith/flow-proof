import { useMemo, useState } from "react";
import {
  run,
  introduced,
  guards,
  type Scenario,
  type Settings,
} from "../src/model";
import { descriptor, labels } from "../src/profiles";
import { ArrowRight } from "lucide-react";

export function Comparison({
  cases,
  settings,
  mask,
  failures,
  replay,
  baseline,
  pin,
}: {
  cases: Scenario[];
  settings: Settings;
  mask: number;
  failures: number[];
  replay: (index: number, flags: number) => void;
  baseline: number;
  pin: (n: number) => void;
}) {
  const [filter, show] = useState("All"),
    [offset, move] = useState(0);
  const original = useMemo(
    () => run(settings, baseline, cases),
    [baseline, settings, cases],
  );
  const rows = cases.map((scenario, index) => {
    const was = original.failures[index],
      now = failures[index];
    const change = introduced(was, now)
      ? "New"
      : now
        ? "Remaining"
        : was
          ? "Fixed"
          : settings.plan
            ? "Unverified"
            : "Clear";
    return { scenario, change, was, now, index };
  });
  const totals = [
    "New",
    "Remaining",
    "Fixed",
    settings.plan ? "Unverified" : "Clear",
  ].map((change) => ({
    change,
    n: rows.filter((r) => r.change === change).length,
  }));
  const visible = rows.filter((r) => filter === "All" || r.change === filter);
  const start = offset < visible.length ? offset : 0;
  const names = (bits: number) =>
    labels(settings)
      .filter((_, i) => bits & (1 << i))
      .join(", ") || (settings.plan ? "Unverified" : "Clear");
  return (
    <section className="comparison">
      <div className="bar">
        <div>
          <h2>Regression comparison</h2>
          <small>
            Compare guard settings on the same {cases.length.toLocaleString()}{" "}
            inputs. A new violation takes priority over an existing one.
          </small>
        </div>
        <button
          className="outline"
          disabled={baseline === mask}
          onClick={() => {
            pin(mask);
            show("All");
            move(0);
          }}
        >
          Pin current guards
        </button>
      </div>
      <p>
        Baseline ·{" "}
        {guards.filter((_, i) => baseline & (1 << i)).join(" + ") ||
          "No guards"}
      </p>
      <div className="filters">
        {[{ change: "All", n: rows.length }, ...totals].map(({ change, n }) => (
          <button
            key={change}
            aria-pressed={filter === change}
            onClick={() => {
              show(change);
              move(0);
            }}
          >
            {change} {n}
          </button>
        ))}
        <button
          disabled={!baseline}
          onClick={() => {
            pin(0);
            show("All");
            move(0);
          }}
        >
          Reset baseline
        </button>
      </div>
      {visible.slice(start, start + 6).map((r) => (
        <button
          key={r.index}
          className="record"
          onClick={() => replay(r.index, introduced(r.was, r.now))}
        >
          <b>
            {descriptor(settings).prefix}-{r.scenario.id}
          </b>
          <span>{names(r.was)}</span>
          <ArrowRight />
          <span>{names(r.now)}</span>
          <b className={r.change === "Fixed" ? "good" : r.now ? "bad" : ""}>
            {r.change}
          </b>
        </button>
      ))}
      {!visible.length && <p>No scenarios match this filter.</p>}
      <div className="filters">
        <button disabled={!start} onClick={() => move(start - 6)}>
          Previous cases
        </button>
        <small>
          {visible.length ? start + 1 : 0}–{Math.min(start + 6, visible.length)}{" "}
          of {visible.length}
        </small>
        <button
          disabled={start + 6 >= visible.length}
          onClick={() => move(start + 6)}
        >
          More cases
        </button>
      </div>
      <small>
        Select a case to replay the baseline against the current guards.
      </small>
    </section>
  );
}
