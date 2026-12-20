import { WatchButton } from "./Monitor";
import { Regressions } from "./Regressions";
import {
  exportChecks,
  importChecks,
  regression,
  type Regression,
} from "../src/regression";
import { Trace } from "./Trace";
import {
  firstDifference,
  gate,
  impact,
  checkpoint,
  type Checkpoint,
} from "../src/decision";
import { Disclosure } from "./Disclosure";
import { Race } from "./Race";
import { Comparison } from "./Comparison";
import { snapshot } from "../src/evidence";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  FileText,
  GitBranch,
  GitFork,
  History,
  Layers,
  LockKeyhole,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import {
  minimumGuards,
  generate,
  guards,
  replay,
  run,
  type Settings,
} from "../src/model";
import {
  profiles,
  descriptor,
  labels,
  magnitude,
  roles,
  type Profile,
} from "../src/profiles";

const tabs = [
  "Overview",
  "Test Studio",
  "Time Travel",
  "Security Center",
  "Rovo Investigator",
];

const paymentCauses = [
  "A payment required independent approval but was released without a valid reviewer.",
  "Two deliveries processed the same request without checking for an existing ticket.",
  "A restricted description was copied to external support.",
];
const marks = [UserRound, Copy, LockKeyhole];
const hosted = window.self !== window.top;
export async function invoke<T>(name: string, data: object) {
  if (!hosted) throw Error("Open FlowProof inside Jira to use this action.");
  const value = await (
    await import("@forge/bridge")
  ).invoke<T>(name, data as Record<string, unknown>);
  return value && typeof value === "object" && "body" in value
    ? value.body
    : (value as T);
}
const readHistory = () => {
  if (hosted) return [];
  try {
    return JSON.parse(
      localStorage.getItem("flowproof-v2") || "[]",
    ) as Settings[];
  } catch {
    return [];
  }
};
export function Testing({
  initial,
  configure,
  active,
}: {
  initial: Settings;
  configure: () => void;
  active: boolean;
}) {
  const [reference, share] = useState("");
  const [chatError, setChatError] = useState("");
  async function investigate(linkOnly = false) {
    try {
      const { rovo } = await import("@forge/bridge");
      const runId = await invoke<string>("shareRun", {
        settings: snapshot(settings),
        scenario: c.id,
        mask,
        baseline,
        fork,
      });
      if (linkOnly) {
        share(runId);
        return;
      }
      await rovo.open({
        type: "forge",
        agentName: "FlowProof Investigator",
        agentKey: "investigator",
        prompt:
          "Investigate FlowProof runId " +
          runId +
          " with investigate-payment. Use selectedFirstDifference for the first change. If null, the traces match. Cite selected trace events. Explain the selected fork separately from the suite, which starts at event one. Compare original and proposed failure counts. Recommend the smallest guard set. Never apply changes.",
      });
      setChatError("");
    } catch {
      setChatError(
        "Unable to open Chat here. Select FlowProof Investigator in Jira Rovo Chat.",
      );
    }
  }
  const [sensitiveText, restrictText] = useState<string>();
  const [page, setPage] = useState(initial.point ? 2 : 0),
    [settings, set] = useState<Settings>({ ...initial, point: undefined }),
    [draft, edit] = useState<Settings>({ ...initial, point: undefined });
  const profile = descriptor(settings),
    titles = labels(settings);
  const causes =
    settings.profile === "payment"
      ? paymentCauses
      : [
          profile.released +
            " without the required independent " +
            settings.reviewer +
            " review.",
          paymentCauses[1],
          "Restricted " +
            profile.team +
            " context reached an external recipient.",
        ];
  const [mask, patch] = useState(
      initial.point?.mask ?? initial.comparison?.proposal ?? 7,
    ),
    [finding, select] = useState(0),
    [position, seek] = useState(initial.point?.event ?? 0),
    [playing, play] = useState(false);
  const [history, save] = useState(readHistory);
  const [sync, setSync] = useState("");
  const [chosen, choose] = useState<number | undefined>(
    initial.point ? initial.point.scenario - 1 : undefined,
  );
  const cases = useMemo(() => generate(settings), [settings]);
  const [baseline, pin] = useState(
    initial.point?.baseline ?? initial.comparison?.baseline ?? 0,
  );
  const before = useMemo(
    () => run(settings, baseline, cases),
    [cases, baseline],
  );
  const after = useMemo(() => run(settings, mask, cases), [cases, mask]);
  const stats = impact(before, after);
  const example =
    before.findings[finding].example ?? after.findings[finding].example;
  const c = cases[chosen ?? -1] ?? example ?? cases[0];
  const [fork, branch] = useState(initial.point?.fork ?? 0);
  const a = replay(c, settings, baseline),
    b = replay(c, settings, mask, fork, baseline);
  const timeline = a.length >= b.length ? a : b;
  const diff = (firstDifference(a, b) ?? 0) - 1;
  const pos = Math.min(position, timeline.length - 1);
  const count = before.findings.filter(
    (f, i) => f.count || after.findings[i].count,
  ).length;
  const [focus, setFocus] = useState(false),
    [notice, notify] = useState("");
  const point: Checkpoint = {
    scenario: c.id,
    mask,
    baseline,
    fork,
    event: pos,
  };
  useEffect(() => share(""), [settings, c.id, mask, baseline, fork]);
  const decision = gate(settings, after.failed);
  useEffect(() => {
    if (!active || page !== 2) {
      setFocus(false);
      return;
    }
    function onKey(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as HTMLElement)?.closest(
          "input,textarea,select,button,[contenteditable]",
        )
      )
        return;
      if (e.key === "Escape") setFocus(false);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        play(false);
        seek(
          Math.max(
            0,
            Math.min(
              timeline.length - 1,
              pos + (e.key === "ArrowRight" ? 1 : -1),
            ),
          ),
        );
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, page, pos, timeline.length]);
  async function saveCase() {
    try {
      const saved = snapshot({ ...settings, point });
      if (hosted) await invoke("library", { settings: saved });
      const list = [
        saved,
        ...history.filter((h) => JSON.stringify(h) !== JSON.stringify(saved)),
      ];
      if (!hosted) localStorage.setItem("flowproof-v2", JSON.stringify(list));
      save(list);
      notify("Case saved in Test Studio");
    } catch {
      notify("Could not save case. Check Jira access or workflow size.");
    }
  }
  function restore(s: Settings) {
    const safe = snapshot(s);
    simulate({ ...safe, point: undefined });
    if (safe.point) {
      const v = safe.point;
      patch(v.mask);
      pin(v.baseline);
      choose(v.scenario - 1);
      branch(v.fork);
      seek(v.event);
      go(2);
    }
  }

  const [checks, setChecks] = useState<Regression[]>([]);
  const [checksStatus, statusChecks] = useState("");
  const [loaded, ready] = useState(!hosted);
  useEffect(() => {
    if (!hosted) return;
    let live = true;
    invoke<string>("checks", {})
      .then((value) => {
        if (!live) return;
        if (value) setChecks(importChecks(value));
        ready(true);
      })
      .catch(() => {
        if (live)
          statusChecks("Could not open saved checks. Reload to try again.");
      });
    return () => {
      live = false;
    };
  }, []);
  const [saving, busySaving] = useState(false);
  async function updateChecks(items: Regression[]) {
    if (!loaded || saving) return;
    if (!hosted) {
      setChecks(items);
      return;
    }
    busySaving(true);
    statusChecks("Saving checks…");
    try {
      await invoke("checks", { data: items.length ? exportChecks(items) : "" });
      setChecks(items);
      statusChecks("Checks saved to your Jira account.");
    } catch {
      statusChecks(
        "Could not save the change. Your previous checks are unchanged.",
      );
    } finally {
      busySaving(false);
    }
  }
  function addCheck() {
    try {
      const entry = regression(
        settings,
        c.id,
        b.some((step) => step.title === "Held for review")
          ? "Hold for review"
          : "Complete safely",
        mask,
      );
      if (!checks.some((r) => JSON.stringify(r) === JSON.stringify(entry))) {
        if (checks.length >= 24) throw Error();
        updateChecks([...checks, entry]);
      }
      go(0);
      requestAnimationFrame(() =>
        document
          .querySelector(".checks")
          ?.scrollIntoView({ block: "center", behavior: "smooth" }),
      );
    } catch {
      notify(
        "Could not add this case. Check suite size and the 24-check limit.",
      );
    }
  }
  const [proposal, propose] = useState<number>();
  useEffect(() => {
    propose(undefined);
  }, [settings]);
  useEffect(() => {
    if (!playing) return;
    if (!active || pos === timeline.length - 1 || page !== 2) {
      play(false);
      return;
    }
    const timer = setTimeout(() => seek(pos + 1), 850);
    return () => clearTimeout(timer);
  }, [active, pos, playing, page]);
  useEffect(() => {
    let active = true;
    let safe: Settings;
    try {
      safe = snapshot({
        ...settings,
        comparison: { baseline, proposal: mask },
      });
    } catch {
      setSync("Large workflow · browser session only.");
      return;
    }
    const next = [
      safe,
      ...history.filter((h) => JSON.stringify(h) !== JSON.stringify(safe)),
    ];
    save(next);
    try {
      if (!hosted) localStorage.setItem("flowproof-v2", JSON.stringify(next));
    } catch {
      setSync("Browser storage unavailable.");
    }
    if (!hosted) return;
    setSync("Saving regression suite…");
    async function syncLibrary() {
      const entries = new Map(next.map((s) => [JSON.stringify(s), s]));
      let cursor: string | null = null;
      do {
        const res: { suites: Settings[]; cursor: string | null } = await invoke(
          "library",
          cursor ? { cursor } : { settings: safe },
        );
        if (!active) return;
        for (const s of res.suites) entries.set(JSON.stringify(s), s);
        cursor = res.cursor;
      } while (cursor);
      save([...entries.values()]);
      setSync("All scenarios saved in Jira · " + entries.size + " available");
    }
    const timer = setTimeout(
      () =>
        syncLibrary().catch(() => {
          if (active) setSync("Jira sync unavailable. Check access and rerun.");
        }),
      240,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [settings, baseline, mask]);
  function go(next: number) {
    setPage(next);
    if (page !== next || next === 2) {
      requestAnimationFrame(() => {
        const target = document.querySelector(
          next === 2 ? ".viewer" : ".suiteNav",
        );
        if (target && target.getBoundingClientRect().top < 0)
          target.scrollIntoView({ block: "start" });
      });
    }
  }
  function jump(index?: number) {
    branch(0);
    choose(index);
    seek(0);
    play(false);
  }
  function open(i: number) {
    branch(0);
    select(i);
    choose(undefined);
    seek(
      Math.max(
        0,
        (before.findings[i].count ? before : after).findings[i].length - 1,
      ),
    );
    play(false);
    go(2);
  }
  function simulate(s: Settings) {
    restrictText(s.note && s.sensitivity ? s.note : undefined);
    notify("");
    pin(s.comparison?.baseline ?? 0);
    patch(s.comparison?.proposal ?? 7);
    branch(0);
    set(s);
    edit(s);
    choose(undefined);
    play(false);
    const results = run(s, 0);
    const first = results.findings.findIndex((f) => f.count);
    select(Math.max(0, first));
    seek(first < 0 ? 0 : results.findings[first].length - 1);
    go(0);
  }
  const controls = (
    <div className="switches">
      {guards.map((name, i) => (
        <label key={name}>
          <input
            type="checkbox"
            checked={!!(mask & (1 << i))}
            onChange={() => patch(mask ^ (1 << i))}
          />
          {name}
        </label>
      ))}
    </div>
  );
  const findings = (
    <div className="findings">
      {before.findings.map((f, i) => {
        const Icon = marks[i];
        return (
          <button
            key={i}
            className={finding === i && page === 2 ? "picked" : ""}
            disabled={!f.count && !after.findings[i].count}
            onClick={() => open(i)}
          >
            <Icon />
            <span>
              {titles[i]}
              <small>
                {f.count} → {after.findings[i].count} affected
              </small>
            </span>
            <ChevronRight />
          </button>
        );
      })}
    </div>
  );
  return (
    <>
      <div className="suiteNav">
        <nav aria-label="Test suite">
          {tabs.map((name, i) => {
            return (
              <button
                key={name}
                className={page === i ? "active" : ""}
                aria-current={page === i ? "page" : undefined}
                onClick={() => go(i)}
              >
                {name}
              </button>
            );
          })}
        </nav>
        <button className="outline" onClick={configure}>
          New suite
        </button>
      </div>
      <div className={"suiteBody view-" + page}>
        <div className="heading">
          <div>
            <small>
              {settings.plan?.name ?? profile.name} <ChevronRight /> Simulation
              #{settings.seed}
            </small>
            <h1>{tabs[page]}</h1>
          </div>
          <div className="runActions">
            <button
              className="primary"
              onClick={() => {
                set({ ...settings });
                go(0);
                play(false);
              }}
            >
              <Play />
              Run {settings.count.toLocaleString()} scenarios
            </button>
          </div>
        </div>
        {settings.plan && page !== 0 && page !== 2 && (
          <details className="coverage">
            <summary>
              Modeled Jira paths · {settings.plan.paths.length} routes ·{" "}
              {settings.count} unverified for live use
            </summary>
            {settings.plan.unknown.join(" · ")}
          </details>
        )}
        {page === 2 && (
          <div className={focus ? "workbench fullReplay" : "workbench"}>
            <aside>
              <h3>
                Findings <em>{count}</em>
              </h3>
              {findings}
              <hr />
              <h3>
                <GitFork />
                Proposed guards
              </h3>
              {controls}
              <button
                className="outline"
                disabled={pos === fork || pos >= a.length}
                onClick={() => {
                  play(false);
                  branch(pos);
                }}
              >
                <GitFork />
                Fork at event {pos + 1}
              </button>
              {fork > 0 && (
                <button onClick={() => branch(0)}>
                  Reset fork from event {fork + 1}
                </button>
              )}
              <p>
                {fork > 0 ? "Earlier events stay unchanged. " : ""}Suite totals
                apply guards from the start.
              </p>
              <button className="outline" onClick={() => go(0)}>
                Compare suite <ArrowRight />
              </button>
              <button
                disabled={fork !== 0 || !loaded || saving}
                title={
                  fork
                    ? "Reset the fork before adding a full-trace check"
                    : "Use current proposal as reference"
                }
                onClick={addCheck}
              >
                Add regression check
              </button>
            </aside>
            <section className="viewer">
              <div className="bar">
                <div>
                  <h2>
                    {chosen === undefined && example
                      ? titles[finding]
                      : settings.plan &&
                          !settings.plan.paths[
                            (c.id - 1) % settings.plan.paths.length
                          ].reviewed
                        ? "Review stage skipped"
                        : "Scenario " + c.id}
                  </h2>
                  <small>
                    {profile.prefix}-{c.id} · {magnitude(settings, c.amount)} ·{" "}
                    {c.deliveries}{" "}
                    {c.deliveries === 1 ? "delivery" : "deliveries"}
                  </small>
                </div>
                <form
                  className="caseJump"
                  key={finding + "-" + chosen}
                  onSubmit={(e) => {
                    e.preventDefault();
                    jump(
                      Number(new FormData(e.currentTarget).get("scenario")) - 1,
                    );
                  }}
                >
                  <button type="reset" onClick={() => jump(undefined)}>
                    {example ? "Shortest trace" : "First scenario"}
                  </button>
                  <label>
                    {profile.prefix}-
                    <input
                      name="scenario"
                      aria-label="Replay scenario"
                      type="number"
                      min={1}
                      max={cases.length}
                      defaultValue={c.id}
                      required
                    />
                  </label>
                  <button className="outline">Go</button>
                </form>
              </div>
              <Trace
                key={[c.id, mask, baseline, fork].join("-")}
                a={a}
                b={b}
                s={settings}
                c={c}
                point={point}
                seek={(n) => {
                  play(false);
                  seek(n);
                }}
                focus={focus}
                toggle={() => setFocus(!focus)}
                save={saveCase}
              />
              {notice && (
                <button role="status" onClick={() => notify("")}>
                  {notice} ×
                </button>
              )}
              <div className="transport">
                {diff >= 0 && (
                  <button
                    className="jumpChange"
                    onClick={() => {
                      play(false);
                      seek(diff);
                    }}
                  >
                    <GitFork />
                    First change · {diff + 1}
                  </button>
                )}
                <button aria-label="Restart" onClick={() => seek(0)}>
                  <RotateCcw />
                </button>
                <button
                  aria-label="Previous"
                  disabled={!pos}
                  onClick={() => seek(pos - 1)}
                >
                  <SkipBack />
                </button>
                <button
                  className="primary"
                  aria-label="Play or pause"
                  onClick={() => {
                    if (pos === timeline.length - 1) seek(0);
                    play(!playing);
                  }}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
                <button
                  aria-label="Next"
                  disabled={pos === timeline.length - 1}
                  onClick={() => seek(pos + 1)}
                >
                  <SkipForward />
                </button>
                <input
                  aria-label="Event"
                  type="range"
                  min={0}
                  max={timeline.length - 1}
                  value={pos}
                  onChange={(e) => {
                    play(false);
                    seek(+e.target.value);
                  }}
                />{" "}
                {pos + 1} / {timeline.length}
              </div>
              <div className="canvas">
                {[a, b].map((trace, lane) => {
                  const fail = trace
                    .slice(0, pos + 1)
                    .some((step) => step.fail !== undefined);
                  return (
                    <div className="lane" key={lane}>
                      <h3>
                        {lane ? <GitBranch /> : <History />}
                        {lane
                          ? "Candidate"
                          : baseline
                            ? "Pinned baseline"
                            : "Original"}
                        <span
                          className={
                            fail
                              ? "bad"
                              : pos < trace.length - 1
                                ? "pending"
                                : settings.plan
                                  ? "unknown"
                                  : "good"
                          }
                        >
                          {fail
                            ? "Failed"
                            : pos >= trace.length - 1
                              ? settings.plan
                                ? "Unverified"
                                : "Passed"
                              : "Running"}
                        </span>
                      </h3>
                      {timeline
                        .slice(
                          Math.max(0, Math.min(timeline.length - 3, pos - 1)),
                          Math.max(0, Math.min(timeline.length - 3, pos - 1)) +
                            3,
                        )
                        .map((_, j) => {
                          const i =
                              Math.max(
                                0,
                                Math.min(timeline.length - 3, pos - 1),
                              ) + j,
                            step = trace[i];
                          const Icon = !step
                            ? Pause
                            : step.fail !== undefined
                              ? X
                              : i === 0
                                ? FileText
                                : i === 1
                                  ? UserRound
                                  : i === 2
                                    ? Activity
                                    : lane
                                      ? Check
                                      : Copy;
                          return (
                            <button
                              key={i}
                              onClick={() => {
                                seek(i);
                                play(false);
                              }}
                              className={
                                "node " +
                                (i === pos
                                  ? "now "
                                  : i > pos
                                    ? "future "
                                    : "") +
                                (step?.fail !== undefined
                                  ? "error"
                                  : lane && i >= diff && diff >= 0
                                    ? "safe"
                                    : "")
                              }
                            >
                              <i>
                                <Icon />
                              </i>
                              <span>
                                <small>
                                  {step?.actor ?? "Stopped"} · {i + 1}
                                </small>
                                <b>{step?.title ?? "No action"}</b>
                                <small>
                                  {step?.detail ?? "Waiting for review"}
                                </small>
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  );
                })}
              </div>
              <div className="trace-map" aria-label="Trace overview">
                {timeline.map((step, index) => (
                  <button
                    key={index}
                    title={
                      "Event " +
                      (index + 1) +
                      " · " +
                      (a[index]?.title ?? "Stopped") +
                      " / " +
                      (b[index]?.title ?? "Stopped")
                    }
                    aria-label={"Jump to event " + (index + 1)}
                    aria-current={pos === index ? "step" : undefined}
                    className={fork === index && fork ? "forked" : ""}
                    onClick={() => {
                      play(false);
                      seek(index);
                    }}
                  >
                    {[a[index], b[index]].map((s, j) => (
                      <span
                        key={j}
                        className={
                          !s
                            ? "stopped"
                            : s.fail !== undefined
                              ? "broken"
                              : s.title !== a[index]?.title
                                ? "protected"
                                : ""
                        }
                      />
                    ))}
                  </button>
                ))}
              </div>
              <div className="reason">
                <GitFork />
                <div>
                  <b>
                    {diff < 0
                      ? "Identical execution"
                      : "First divergence at event " + (diff + 1)}
                  </b>
                  <p>
                    {diff < 0
                      ? a.slice(0, fork).some((s) => s.fail !== undefined)
                        ? "An earlier failure survives this fork. Move back to the first violation."
                        : "No enabled guard changes this scenario."
                      : causes[a[diff]?.fail ?? b[diff]?.fail ?? finding]}
                  </p>
                </div>
                <button onClick={() => go(4)}>
                  <Sparkles />
                  Investigate
                </button>
              </div>
              {[...a, ...b].some((step) => step.fail === 1) && (
                <Race key={c.id} deliveries={c.deliveries} />
              )}
            </section>
          </div>
        )}
        <div hidden={page !== 0}>
          <div className="releaseBoard">
            <div className="scoreBand">
              <div>
                <small>
                  {baseline ? "Pinned baseline" : "Baseline · No guards"}
                </small>
                <strong>
                  {before.failed.toLocaleString()} <span>failed</span>
                </strong>
                <progress value={before.failed} max={cases.length} />
              </div>
              <ArrowRight />
              <div className={after.failed ? "unsafe" : "clean"}>
                <small>
                  Proposed guards ·{" "}
                  {[1, 2, 4].filter((bit) => mask & bit).length} of 3 enabled
                </small>
                <strong>{after.failed} failed in proposal</strong>
                <progress value={after.failed} max={cases.length} />
              </div>
              <div className="releaseNext">
                <small>
                  {cases.length.toLocaleString()} generated scenarios ·{" "}
                  {profile.name}
                </small>
                <strong>
                  {after.failed
                    ? "Hold for fixes"
                    : decision.unresolved.length
                      ? "Verify before release"
                      : "Policy checks passed"}
                </strong>
                <span>
                  {after.failed
                    ? "Replay the remaining violations before release."
                    : decision.unresolved.length
                      ? "Modeled checks passed. Live evidence is incomplete."
                      : "Model only. No changes applied to Jira."}
                </span>
              </div>
            </div>
            <div className="columns resultGrid">
              <section>
                <div className="splitTitle">
                  <h2>Guard impact</h2>
                  <span>
                    {stats.newCases} new · {stats.remaining} remaining
                  </span>
                </div>
                <p className="explainer">
                  Select a finding to replay it. Scenarios can overlap.
                </p>
                {findings}
                <div className="impact">
                  <span>
                    <b>{after.held}</b>held for review
                  </span>
                  <span>
                    <b>{after.suppressed.toLocaleString()}</b>duplicates
                    suppressed
                  </span>
                  <span>
                    <b>{after.redacted}</b>copies redacted
                  </span>
                </div>
                <small>
                  Simulated tasks {stats.tasks.join(" → ")} · Exposed copies{" "}
                  {stats.exposures.join(" → ")}. Holds stop processing.
                </small>
                <p className="validChecks">
                  {stats.validControls ? (
                    <>
                      <b>
                        {stats.validControlsHeld} of {stats.validControls} valid
                        controls held
                      </b>{" "}
                      · Independent review on time, one delivery, internal
                      audience.
                    </>
                  ) : (
                    "No valid controls sampled. Increase the suite size or check review routes."
                  )}
                </p>
                <div className="setupActions">
                  <button
                    className="primary"
                    onClick={() => {
                      const i = before.findings.findIndex(
                        (v, j) => v.count || after.findings[j].count,
                      );
                      if (i >= 0) open(i);
                      else go(2);
                    }}
                  >
                    Open Time Travel <ArrowRight />
                  </button>
                  <button onClick={() => go(4)}>Review proposed fixes</button>
                </div>
              </section>
              <section>
                <h2>Proposed guards</h2>
                <p className="explainer">
                  Changes rerun the simulation from the first event.
                </p>
                {controls}
                {baseline !== 0 && (
                  <small>
                    Pinned:{" "}
                    {guards.filter((_, i) => baseline & (1 << i)).join(" + ")}
                  </small>
                )}
                <WatchButton
                  settings={settings}
                  mask={mask}
                  baseline={baseline}
                />
                {decision.unresolved.length > 0 && (
                  <div className="releaseTasks">
                    <h3>
                      <ShieldCheck /> Still unverified
                    </h3>
                    {decision.unresolved.map((task) => (
                      <details key={task}>
                        <summary>{task}</summary>
                        <p>
                          {task.includes("permission")
                            ? "Try the transition as both a requester and an independent reviewer in a test project. Check who can reach Done."
                            : task.includes("Trigger")
                              ? "Run one controlled delivery and inspect the rule’s audit log. Confirm the trigger and actor."
                              : task.includes("description")
                                ? "Enter non-sensitive text and compare recipients in Security Center."
                                : task.includes("routes")
                                  ? "Raise the test count to include each imported route."
                                  : task.includes("export")
                                    ? "In Workflow paths, load the saved Automation rule JSON to compare its actions."
                                    : "Confirm the reviewer, transition rules and destination access with a Jira administrator."}
                        </p>
                      </details>
                    ))}
                  </div>
                )}
                <details className="scopePanel">
                  <summary>Test scope and assumptions</summary>
                  <Scope settings={settings} />
                </details>
                <p role="status">{sync}</p>
                <div className="setupActions">
                  <button className="outline" onClick={() => go(1)}>
                    Edit test settings
                  </button>
                  <button onClick={() => go(3)}>Check disclosure</button>
                </div>
              </section>
            </div>
          </div>
          <fieldset disabled={!loaded || saving} className="savedChecks">
            <small role="status">{checksStatus}</small>
            <Regressions
              settings={settings}
              items={checks}
              update={updateChecks}
              mask={mask}
              open={(r, event) => {
                restore({
                  ...r.settings,
                  point: {
                    baseline: r.reference,
                    mask,
                    scenario: r.id,
                    event,
                    fork: 0,
                  },
                });
                requestAnimationFrame(() =>
                  document
                    .querySelector(".viewer")
                    ?.scrollIntoView({ block: "start" }),
                );
              }}
            />
          </fieldset>
          <Comparison
            key={JSON.stringify(settings)}
            baseline={baseline}
            pin={(value) => {
              pin(value);
              branch(0);
              play(false);
              seek(0);
            }}
            settings={settings}
            cases={cases}
            mask={mask}
            failures={after.failures}
            replay={(index, flags) => {
              choose(index);
              branch(0);
              play(false);
              seek(
                Math.max(
                  0,
                  replay(
                    cases[index],
                    settings,
                    flags ? mask : baseline,
                  ).findIndex(
                    (s) =>
                      s.fail !== undefined &&
                      (!flags || !!(flags & (1 << s.fail))),
                  ),
                ),
              );
              go(2);
            }}
          />
        </div>
        <div hidden={page !== 1}>
          <div className="columns">
            <section>
              <h2>Workflow policy</h2>
              <label>
                <input
                  type="checkbox"
                  checked={!!draft.requireAuthorSeparation}
                  onChange={(e) =>
                    edit({
                      ...draft,
                      requireAuthorSeparation: e.target.checked,
                    })
                  }
                />
                Block self-approval even below the review threshold
              </label>
              <label>
                Scenario family
                <select
                  value={draft.profile}
                  onChange={(e) => {
                    const key = e.target.value as Profile,
                      p = profiles[key];
                    edit({
                      ...draft,
                      profile: key,
                      limit: p.limit,
                      reviewer: p.reviewer,
                      audience: p.team,
                    });
                  }}
                >
                  {Object.entries(profiles).map(([k, p]) => (
                    <option key={k} value={k}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Required reviewer
                <select
                  value={draft.reviewer}
                  onChange={(e) => edit({ ...draft, reviewer: e.target.value })}
                >
                  {roles.map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={draft.allReviews}
                  onChange={(e) =>
                    edit({ ...draft, allReviews: e.target.checked })
                  }
                />
                Require review at every level
              </label>
              <p>
                Choose a threshold, event order and delivery pattern. Imported
                routes use synthetic actors and policy inputs. The author cannot
                satisfy a required review.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  simulate(draft);
                }}
              >
                {(
                  [
                    ["limit", descriptor(draft).unit, descriptor(draft).max],
                    ["burst", "Maximum simultaneous deliveries", 100],
                    ["count", "Generated scenarios", 2000],
                    ["seed", "Replay seed", 999999],
                  ] as const
                ).map(([k, label, max]) => (
                  <label key={k}>
                    {label}
                    <input
                      type="number"
                      min="1"
                      max={max}
                      required
                      value={draft[k] || ""}
                      onChange={(e) => edit({ ...draft, [k]: +e.target.value })}
                    />
                  </label>
                ))}
                <label>
                  Delivery order
                  <select
                    value={draft.order}
                    onChange={(e) => edit({ ...draft, order: e.target.value })}
                  >
                    <option>Mixed</option>
                    <option>Oldest first</option>
                    <option>Newest first</option>
                  </select>
                </label>
                <button className="primary">Generate and run</button>
              </form>
              <hr />
              <h3>Regression library</h3>
              <label>
                Open shared evidence
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.currentTarget.files?.[0];
                    if (!file) return;
                    try {
                      if (file.size > 2000000) throw Error();
                      const data = JSON.parse(await file.text());
                      if (data.format !== "FlowProof/1") throw Error();
                      restore({
                        ...data.settings,
                        point: checkpoint(data.point, data.settings.count),
                      });
                    } catch {
                      setSync(
                        "Invalid evidence. Choose an exported FlowProof JSON file.",
                      );
                    }
                  }}
                />
              </label>
              <p>
                {sync || "Saved on this browser."} Text and status names are
                removed. Replays retain sensitivity decisions.
              </p>
              {history.map((h, i) => (
                <button key={i} onClick={() => restore(h)}>
                  <History />
                  {h.point &&
                    "Case " +
                      descriptor(h).prefix +
                      "-" +
                      h.point.scenario +
                      " · Event " +
                      (h.point.event + 1) +
                      " · "}
                  #{h.seed} · {h.count} cases · {magnitude(h, h.limit)} ·{" "}
                  {h.burst} deliveries · {h.plan ? "Jira" : "Policy"} ·{" "}
                  {h.order} ·{" "}
                  {!h.contentChecked
                    ? "Text untested"
                    : h.sensitivity && h.audience !== "Public"
                      ? "Restricted"
                      : "Open"}
                </button>
              ))}
            </section>
            <div className="studioTools">
              <section>
                <h2>Workflow under test</h2>
                <Scope settings={settings} />
                <button className="outline" onClick={configure}>
                  Change workflow
                </button>
              </section>
            </div>
          </div>
        </div>
        {page === 3 && (
          <div className="columns">
            <section>
              <h2>ContextVault</h2>
              <p>
                Use fictional text only. Text stays local unless you explicitly
                send it to Rovo.
              </p>
              {settings.sensitivity !== undefined && !settings.note && (
                <p className="coverage">
                  Restored suite ·{" "}
                  {!settings.contentChecked
                    ? "no description tested"
                    : settings.sensitivity
                      ? "sensitive"
                      : "no match"}
                  . Original text was removed. Applying the example below
                  replaces the saved decision for this run.
                </p>
              )}
              <label>
                Restricted concepts and aliases
                <input
                  value={draft.aliases}
                  onChange={(e) => edit({ ...draft, aliases: e.target.value })}
                />
              </label>
              <label>
                Allowed audience
                <select
                  value={draft.audience}
                  onChange={(e) => edit({ ...draft, audience: e.target.value })}
                >
                  <option>{descriptor(draft).team}</option>
                  <option>Public</option>
                </select>
              </label>
              <label>
                Source description
                <textarea
                  value={draft.note}
                  maxLength={800}
                  onChange={(e) => {
                    restrictText(undefined);
                    edit({ ...draft, note: e.target.value });
                  }}
                />
              </label>
              <button
                className="primary"
                onClick={() =>
                  simulate({
                    ...settings,
                    note: draft.note,
                    aliases: draft.aliases,
                    audience: draft.audience,
                    sensitivity:
                      sensitiveText === draft.note && !!draft.note.trim()
                        ? true
                        : undefined,
                    contentChecked: undefined,
                  })
                }
              >
                Apply to simulation
              </button>
            </section>
            <section>
              <Disclosure
                key={draft.profile}
                draft={draft}
                restricted={sensitiveText === draft.note}
                mark={(v) => restrictText(v ? draft.note : undefined)}
              />
            </section>
          </div>
        )}
        {page === 4 && (
          <div className="columns">
            <section>
              <h2>
                Evidence for {profile.prefix}-{c.id}
              </h2>
              {b.filter((step) => step.fail !== undefined).length > 0 && (
                <p>
                  Candidate violations ·{" "}
                  {[
                    ...new Set(
                      b
                        .filter((step) => step.fail !== undefined)
                        .map((step) => titles[step.fail!]),
                    ),
                  ].join(", ")}
                </p>
              )}
              {a.map(
                (step, i) =>
                  step.fail !== undefined &&
                  a.findIndex((s) => s.fail === step.fail) === i && (
                    <p key={i}>
                      Event {i + 1} · {causes[step.fail]}
                    </p>
                  ),
              )}
              {!a.some((step) => step.fail !== undefined) && (
                <p>No violation in the baseline trace.</p>
              )}
              <h3>Guard comparison</h3>
              <p>
                {before.failed} failures in the baseline · {after.failed} with
                the selected guards.
              </p>
              {controls}
              <button
                className="outline"
                onClick={() => propose(minimumGuards(settings, cases))}
              >
                Find smallest fix
              </button>
              {proposal !== undefined && (
                <blockquote>
                  <b>
                    {guards.filter((_, i) => proposal & (1 << i)).join(" + ") ||
                      "No changes required"}
                  </b>
                  <p>
                    Smallest set that eliminates the modeled failures across{" "}
                    {cases.length} cases from event 1. Live Jira settings stay
                    unchanged.
                  </p>
                  <button
                    className="primary"
                    onClick={() => {
                      patch(proposal);
                      branch(0);
                      seek(
                        Math.max(
                          0,
                          a.findIndex((s) => s.fail !== undefined),
                        ),
                      );
                      go(2);
                    }}
                  >
                    Apply to simulation and replay
                  </button>
                </blockquote>
              )}
              <button className="outline" onClick={() => go(2)}>
                Open replay
              </button>
            </section>
            <section>
              <h2>Ask FlowProof Investigator</h2>
              <p>
                In Jira, open Rovo Chat and select FlowProof Investigator. The
                agent uses a one-hour snapshot with source text and status names
                removed. This page shows deterministic evidence.
              </p>
              <blockquote>
                Run seed {settings.seed} with a{" "}
                {magnitude(settings, settings.limit)} threshold and{" "}
                {settings.burst} deliveries. Explain the first failing event for
                each rule and compare the smallest set of guards.
              </blockquote>
              <button
                className="primary"
                onClick={() => investigate()}
                disabled={!hosted}
              >
                <Sparkles />
                Open Rovo Chat
              </button>
              <button
                className="outline"
                disabled={!hosted}
                onClick={() => investigate(true)}
              >
                Create MCP run reference
              </button>
              {reference && (
                <p>
                  Private for one hour · <code>{reference}</code>
                </p>
              )}
              <p>{chatError}</p>
              <button
                className="outline"
                onClick={() => simulate({ ...settings, burst: 100 })}
              >
                Simulate 100 deliveries
              </button>
            </section>
          </div>
        )}
      </div>
    </>
  );
}

function Scope({ settings: s }: { settings: Settings }) {
  return (
    <>
      <p>
        {s.plan?.name ?? descriptor(s).name} · {s.plan?.paths.length ?? 1}{" "}
        {s.plan?.paths.length && s.plan.paths.length > 1 ? "routes" : "route"} ·{" "}
        {s.burst} maximum deliveries
      </p>
      <p>
        Generated inputs test the selected policy. No Jira actions run here. The
        proposed guards are test settings only.
      </p>
      <p>
        {s.plan?.create === false
          ? "Task creation excluded"
          : "Task creation included"}{" "}
        ·{" "}
        {s.plan?.copy === false ? "Copy excluded" : "Description copy included"}
      </p>
      {s.plan?.copy !== false && !s.note.trim() && !s.contentChecked && (
        <p className="coverage">
          Disclosure coverage needs a test description in Security Center.
        </p>
      )}
      {s.plan && (
        <details>
          <summary>Review imported paths</summary>
          {s.plan.paths.map((route, i) => (
            <p key={i}>
              {route.names.join(" → ")} ·{" "}
              {route.reviewed ? "Stage visited" : "Stage skipped"}
            </p>
          ))}
        </details>
      )}
    </>
  );
}
