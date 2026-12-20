import { useEffect, useState } from "react";
import {
  ArrowRight,
  GitBranch,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  History,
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
  const routes = plan?.paths.length ?? 0;
  const fullyChecked = Math.max(0, draft.count - 4 * routes);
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
        Check for skipped approvals, duplicate tasks and restricted data before
        release.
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
                Import paths from Jira, or skip this step to test a policy on
                its own.
              </p>
            )}
            <div className="setupActions">
              <button
                className={plan || family ? "outline" : "primary"}
                onClick={browse}
              >
                {plan ? "Change workflow" : "Choose Jira workflow"}{" "}
                <ArrowRight />
              </button>
              {plan && <button onClick={clear}>Use policy only</button>}
            </div>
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
              <div className="policyFields">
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
                  </>
                )}{" "}
              </div>
              {family && (
                <>
                  {" "}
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
                    Compare an unguarded baseline with approval, deduplication
                    and redaction enabled.
                  </p>
                  {plan?.controls === 2 && draft.count < routes * 5 && (
                    <p role="status" className="samplingWarning">
                      Only {fullyChecked} of {routes} routes get all five review
                      checks. Run {5 * routes} tests for full coverage of these
                      checks.
                    </p>
                  )}
                  <button className="primary">
                    <Play /> Run {draft.count.toLocaleString()} tests
                  </button>
                </>
              )}
            </form>
          </section>
        </div>
        <div className="testGuide">
          <div className="guideBody">
            <h2>How the comparison works</h2>
            <svg
              className="branchArt"
              viewBox="0 0 370 136"
              fill="none"
              aria-hidden="true"
            >
              <g strokeWidth="2" strokeLinecap="round">
                <path stroke="#74859f" d="M24 68H80C112 68 100 30 134 30H340" />
                <path stroke="#5140d8" d="M80 68C112 68 100 106 134 106H340" />
                <g fill="white" stroke="#74859f">
                  <circle cx="24" cy="68" r="7" />
                  <circle cx="80" cy="68" r="7" />
                  <circle cx="340" cy="30" r="7" />
                </g>
                <circle cx="340" cy="106" r="7" fill="white" stroke="#5140d8" />
              </g>
              <rect
                x="138"
                y="13"
                width="148"
                height="34"
                rx="6"
                fill="#e8edf4"
              />
              <rect
                x="138"
                y="89"
                width="148"
                height="34"
                rx="6"
                fill="#e8e5ff"
              />
              <g textAnchor="middle" fontWeight="600" fontSize="14">
                <text x="212" y="35" fill="#36465e">
                  Baseline
                </text>
                <text x="212" y="111" fill="#4433bf">
                  Proposed guards
                </text>
              </g>
            </svg>
            <p>
              Run the same scenarios twice. Open a failure in <b>Time Travel</b>{" "}
              to see exactly where the paths diverge.
            </p>
            <div className="safeNote">
              <ShieldCheck />
              <span>
                Simulations never change Jira or trigger live actions.
              </span>
            </div>
          </div>{" "}
          <section className="saved">
            <h2>
              <History />
              Saved test suites
            </h2>
            {saved.length > 0 && (
              <p>Saved runs use numbered stages and omit source text.</p>
            )}
            {loading
              ? "Reading suites…"
              : error ||
                (!saved.length ? (
                  <p>Your first run will appear here.</p>
                ) : null)}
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
      </div>
    </div>
  );
}
