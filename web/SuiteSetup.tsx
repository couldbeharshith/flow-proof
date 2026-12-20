import { useEffect, useState } from "react";
import { ArrowRight, GitBranch, Play, RotateCcw } from "lucide-react";
import { defaults, profiles, type Profile } from "../src/profiles";
import { testDefaults, type Settings } from "../src/model";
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
        <section>
          <h2>
            <GitBranch /> {plan ? plan.name : "Workflow source"}
          </h2>
          {plan ? (
            <>
              <p>
                {plan.paths.length} routes ·{" "}
                {plan.paths.filter((p) => !p.reviewed).length} skip the selected
                review stage
              </p>
              <p>
                {plan.create ? "Test task creation" : "Task creation excluded"}{" "}
                · {plan.copy ? "Test copying" : "Copy excluded"}
              </p>
              <p>Unverified · {plan.unknown.join(" · ")}</p>
            </>
          ) : (
            <p>
              Import Jira paths and an optional Automation export, or test a
              proposed policy independently of Jira configuration.
            </p>
          )}
          <button className="outline" onClick={browse}>
            {plan ? "Change workflow" : "Choose Jira workflow"} <ArrowRight />
          </button>
          {plan && <button onClick={clear}>Use policy only</button>}
          <hr />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (family) launch(draft);
            }}
          >
            <h2>Test policy</h2>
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
                    onChange={(e) => set({ ...draft, limit: +e.target.value })}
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
                    onChange={(e) => set({ ...draft, count: +e.target.value })}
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
                    onChange={(e) => set({ ...draft, burst: +e.target.value })}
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
        <div>
          <section>
            <h2>What gets tested</h2>
            <ol className="steps">
              <li>
                <b>Generate edge cases</b>
                <p>
                  Vary who approves, when approval arrives, the threshold and
                  how often automation fires.
                </p>
              </li>
              <li>
                <b>Replay the failure</b>
                <p>
                  Step through each event in Time Travel. Change a guard and
                  find the first difference.
                </p>
              </li>
              <li>
                <b>Keep the regression</b>
                <p>
                  Reopen the same inputs after a policy change and check for new
                  failures.
                </p>
              </li>
            </ol>
            <small>
              Testing uses generated events. It never creates tickets, moves
              work or applies changes to Jira.
            </small>
          </section>
          <section>
            <h2>Saved test suites</h2>
            <p>
              Saved paths use numbered stages. Original text, terms and status
              names are removed.
            </p>
            {loading
              ? "Reading suites…"
              : error ||
                (!saved.length ? "Your first run will appear here." : null)}
            {saved.map((s, i) => (
              <button
                className="outline savedRun"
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
              </button>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
