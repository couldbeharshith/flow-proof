import { useState } from "react";
import {
  expectations,
  exportChecks,
  importChecks,
  checkLimit,
  examples,
  evaluateCase,
  type Expectation,
  type Regression,
} from "../src/regression";
import { guards, type Settings } from "../src/model";
import { descriptor } from "../src/profiles";

export function Regressions({
  settings,
  items,
  update,
  mask,
  open,
}: {
  settings: Settings;
  items: Regression[];
  update: (items: Regression[]) => void;
  mask: number;
  open: (r: Regression, event: number) => void;
}) {
  const [message, notify] = useState("");
  const results = items.map((r) => evaluateCase(r, mask));
  const total = (s: string) => results.filter((r) => r.status === s).length;
  return (
    <section className="checks">
      <div className="bar">
        <h2>Regression checks</h2>
        <button
          className="outline"
          onClick={() => {
            try {
              const next = examples(settings);
              const list = Array.from(
                new Map(
                  [...items, ...next].map((v) => [JSON.stringify(v), v]),
                ).values(),
              );
              if (list.length > checkLimit) throw Error();
              update(list);
              notify(
                next.length +
                  " applicable checks found. Reference uses all three guards.",
              );
            } catch {
              notify("Use a smaller suite or remove checks. Maximum 24.");
            }
          }}
        >
          Add checks from this run
        </button>
      </div>
      <p>
        Set expectations for individual cases. Change the proposed guards above
        to retest the same inputs. Checks run from event one. In Jira, changes
        are saved to your account.
      </p>
      <div className="runActions">
        <button
          disabled={!items.length}
          onClick={() => {
            const link = document.createElement("a");
            link.download = "flowproof-checks.json";
            link.href = URL.createObjectURL(
              new Blob([exportChecks(items)], { type: "application/json" }),
            );
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 5000);
          }}
        >
          Download checks
        </button>
        <label>
          Load checks
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 250000) throw Error();
                const rows = importChecks(await file.text());
                const next = Array.from(
                  new Map(
                    [...items, ...rows].map((r) => [JSON.stringify(r), r]),
                  ).values(),
                );
                if (next.length > checkLimit) {
                  notify("Up to 24 checks. Remove some before importing.");
                  return;
                }
                update(next);
                notify(
                  "Local file · " +
                    (next.length - items.length) +
                    " checks added. Origin unverified. Results recomputed against your proposed guards.",
                );
              } catch {
                notify("Invalid checks file. Existing checks kept.");
              }
            }}
          />
        </label>
      </div>
      {items.length > 0 && (
        <details>
          <summary>Run checks in CI</summary>
          <p>
            Download the checks and run this command in a FlowProof checkout
            with Bun. The guard mask follows the current proposal.
          </p>
          <code>bun run check:workflow flowproof-checks.json {mask}</code>
          <p>
            Exit 1 flags failures. Exit 2 means coverage is incomplete or the
            file is invalid. Exit 0 covers modeled checks only.
          </p>
        </details>
      )}
      {message && <small role="status">{message}</small>}
      {items.length > 0 && (
        <>
          <div className="checkStats" aria-live="polite">
            {["Preserved", "Regressed", "Fixed", "Failing", "Unverified"].map(
              (s) => (
                <b
                  key={s}
                  className={
                    total(s) && ["Regressed", "Failing"].includes(s)
                      ? "bad"
                      : ""
                  }
                >
                  {total(s)} {s.toLowerCase()}
                </b>
              ),
            )}
          </div>
          {items.map((r, i) => {
            const v = results[i];
            const code = descriptor(r.settings).prefix + "-" + r.id;
            return (
              <div className="checkRow" key={i}>
                <div>
                  <b>
                    {code} · Seed {r.settings.seed}
                  </b>
                  <small>
                    Reference ·{" "}
                    {guards
                      .filter((_, i) => r.reference & (1 << i))
                      .join(" + ") || "No guards"}
                  </small>
                </div>
                <select
                  aria-label={"Expected outcome for " + code}
                  value={r.expected}
                  onChange={(e) =>
                    update(
                      items.map((item, j) =>
                        i === j
                          ? { ...item, expected: e.target.value as Expectation }
                          : item,
                      ),
                    )
                  }
                >
                  {expectations.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <div>
                  <b
                    className={
                      v.status === "Unverified" ? "" : v.after ? "good" : "bad"
                    }
                  >
                    {v.status}
                  </b>
                  <small>
                    Model · {v.before ? "Pass" : "Fail"} →{" "}
                    {v.after ? "Pass" : "Fail"}
                  </small>
                </div>
                <button
                  className="outline"
                  onClick={() => open(r, (v.event ?? 1) - 1)}
                >
                  {v.event ? "Replay event " + v.event : "View replay"}
                </button>
                <button
                  aria-label={"Remove check " + (i + 1)}
                  onClick={() => update(items.filter((_, j) => i !== j))}
                >
                  Remove
                </button>
              </div>
            );
          })}
          <button
            onClick={() => {
              update([]);
              notify("");
            }}
          >
            Clear checks
          </button>
        </>
      )}
    </section>
  );
}
