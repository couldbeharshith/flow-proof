import { useEffect, useState } from "react";
import {
  ArrowRight,
  GitBranch,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  History,
  Waypoints,
  GitCompare,
  ListChecks,
} from "lucide-react";
import { defaults, profiles, type Profile } from "../src/profiles";
import { guards, testDefaults, type Settings } from "../src/model";
import { snapshot } from "../src/evidence";
import type { Plan } from "../src/import";
import { invoke } from "./main";
export function SuiteSetup({
  plan,
  launch,
  browse,
  clear,
}: {
  plan?: Plan;
  launch: (s: Settings) => void;
  browse: () => void;
  clear: () => void;
}) {
  const [draft, set] = useState(() => ({
    ...testDefaults,
    seed: 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 999999),
    plan,
  }));
  const [family, select] = useState<Profile | "">("");
  const [saved, list] = useState<Settings[]>([]);
  const [error, warn] = useState("");
  const [loading, wait] = useState(true);
  useEffect(() => {
    let mounted = true;
    async function read() {
      try {
        const suites: Settings[] = [];
        if (window.self === window.top)
          suites.push(
            ...JSON.parse(localStorage.getItem("flowproof-v2") || "[]"),
          );
        else {
          let cursor: string | null = null;
          do {
            const res: { cursor: string | null; suites: Settings[] } =
              await invoke("library", { cursor });
            suites.push(...res.suites);
            cursor = res.cursor;
          } while (cursor && mounted && suites.length < 100);
        }
        if (mounted) list(suites.map(snapshot));
      } catch {
        if (mounted)
          warn("Saved suites are unavailable. You can still run tests.");
      } finally {
        if (mounted) wait(false);
      }
    }
    read();
    return () => {
      mounted = false;
    };
  }, []);
  return (
    <div className="setup">
      <h1>Test a workflow change</h1>
      <p className="intro">
        Find approval gaps, duplicate work and disclosure risks before changing
        Jira.
      </p>
      <div className="setupGrid">
        <div>
          <section className="builder">
            <h2>
              <GitBranch /> {plan ? plan.name : "Workflow source"}
            </h2>
            {plan ? (
              <>
                <p>
                  {plan.paths.length} routes ·{" "}
                  {plan.paths.filter((p) => !p.reviewed).length} skip the
                  selected review stage
                </p>
                <p>
                  {plan.create
                    ? "Test task creation"
                    : "Task creation excluded"}{" "}
                  · {plan.copy ? "Test copying" : "Copy excluded"}
                </p>
                <p>Unverified · {plan.unknown.join(" · ")}</p>
              </>
            ) : (
              <p>
                Choose a workflow to test its actual routes. You can also start
                with a policy below.
              </p>
            )}
            <button className="primary" onClick={browse}>
              {plan ? "Change workflow" : "Choose Jira workflow"} <ArrowRight />
            </button>
            {plan && <button onClick={clear}>Use policy only</button>}
            <hr />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (family) launch({ ...draft, plan });
              }}
            >
              <h2>
                <SlidersHorizontal />
                Test policy
              </h2>
              <label>
                Policy family
                <select
                  required
                  value={family}
                  onChange={(e) => {
                    const p = e.target.value as Profile;
                    select(p);
                    if (p)
                      set({
                        ...draft,
                        ...defaults(p),
                        aliases: draft.aliases,
                        note: draft.note,
                      });
                  }}
                >
                  <option value="">Choose a policy</option>
                  {Object.entries(profiles).map(([id, p]) => (
                    <option key={id} value={id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              {family && (
                <>
                  <label>
                    {profiles[family].unit}
                    <input
                      required
                      type="number"
                      min={1}
                      max={profiles[family].max}
                      value={draft.limit || ""}
                      onChange={(e) =>
                        set({ ...draft, limit: +e.target.value })
                      }
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.allReviews}
                      onChange={(e) =>
                        set({ ...draft, allReviews: e.target.checked })
                      }
                    />
                    Require independent review at every level
                  </label>
                  <label>
                    Number of tests
                    <input
                      type="number"
                      required
                      min="1"
                      max="2000"
                      value={draft.count || ""}
                      onChange={(e) =>
                        set({ ...draft, count: +e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Maximum concurrent deliveries
                    <input
                      type="number"
                      required
                      min="1"
                      max="100"
                      value={draft.burst || ""}
                      onChange={(e) =>
                        set({ ...draft, burst: +e.target.value })
                      }
                    />
                  </label>
                  {plan?.copy !== false && (
                    <>
                      <label>
                        Restricted terms, separated by commas
                        <input
                          maxLength={500}
                          value={draft.aliases}
                          onChange={(e) =>
                            set({ ...draft, aliases: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        Text to test for disclosure
                        <textarea
                          maxLength={800}
                          value={draft.note}
                          onChange={(e) =>
                            set({ ...draft, note: e.target.value })
                          }
                        />
                      </label>
                      <small>
                        Use non-sensitive text. Leave blank to skip content
                        classification. Only the sensitivity decision is saved.
                      </small>
                    </>
                  )}
                  <p>
                    Baseline starts without guards. Compare with independent
                    approval, duplicate prevention and redaction. You can change
                    either policy after the run.
                  </p>
                  <button className="primary">
                    <Play /> Run {draft.count.toLocaleString()} tests
                  </button>
                </>
              )}
            </form>
          </section>
          <section className="saved">
            <h2>
              <History />
              Saved test suites
            </h2>
            <p>Saved runs retain numbered stages and omit source text.</p>
            {loading
              ? "Reading suites…"
              : error ||
                (!saved.length ? "Your first run will appear here." : null)}
            {saved.map((s, i) => (
              <button
                className="outline savedRun"
                title={
                  s.comparison
                    ? guards
                        .filter((_, j) => s.comparison!.proposal & (1 << j))
                        .join(", ")
                    : "Saved test"
                }
                key={i}
                onClick={() => launch(s)}
              >
                <RotateCcw />
                {profiles[s.profile].name} ·{" "}
                {s.plan ? s.plan.paths.length + " routes" : "Policy"} · #
                {s.seed}
                {s.point
                  ? " · Case " + s.point.scenario
                  : " · " + s.count + " tests"}
                {s.comparison && (
                  <small>
                    {[s.comparison.baseline, s.comparison.proposal]
                      .map((m) => guards.filter((_, j) => m & (1 << j)).length)
                      .join(" → ")}{" "}
                    guards
                  </small>
                )}
              </button>
            ))}
          </section>
        </div>
        <div className="testGuide">
          <svg
            className="branchArt"
            viewBox="0 0 330 96"
            fill="none"
            aria-hidden="true"
          >
            <g strokeWidth="2.5" strokeLinecap="round">
              <path stroke="#7560e9" d="M24 48H84C116 48 103 19 139 19H286" />
              <path
                stroke="#9289c3"
                strokeDasharray="5 6"
                d="M85 48C116 48 103 77 139 77H286"
              />
              <g fill="white" stroke="#715be0">
                <circle cx="24" cy="48" r="8" />
                <circle cx="85" cy="48" r="8" />
                <rect x="169" y="10" width="18" height="18" rx="5" />
                <rect x="169" y="68" width="18" height="18" rx="5" />
              </g>
              <circle cx="290" cy="19" r="14" fill="#e1f7f0" stroke="#189475" />
              <path d="M284 19l4 4 8-9" stroke="#13765e" />
              <circle cx="290" cy="77" r="14" fill="#ffefea" stroke="#df6849" />
              <path d="M285 72l10 10m0-10-10 10" stroke="#c54b2d" />
            </g>
          </svg>
          <h2>From workflow to regression test</h2>
          <ol className="steps">
            <li>
              <Waypoints />
              <div>
                <b>Generate edge cases</b>
                <p>
                  Vary reviewers, thresholds, timing and concurrent deliveries.
                </p>
              </div>
            </li>
            <li>
              <GitCompare />
              <div>
                <b>Replay in Time Travel</b>
                <p>
                  Change one guard and see where the original and proposed paths
                  diverge.
                </p>
              </div>
            </li>
            <li>
              <ListChecks />
              <div>
                <b>Save a regression check</b>
                <p>Run the same inputs again to catch a returning failure.</p>
              </div>
            </li>
          </ol>
          <div className="safeNote">
            <ShieldCheck />
            <span>
              Tests run in isolation. They never change Jira or trigger live
              actions.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
