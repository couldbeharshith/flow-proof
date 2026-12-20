import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  Radio,
  RefreshCw,
  Download,
  ShieldAlert,
  GitPullRequestArrow,
} from "lucide-react";
import type { Watch, Review } from "../src/watch";
import type { Settings } from "../src/model";
import { snapshot } from "../src/evidence";
import { invoke } from "./main";

type State = { contract: Watch; result: Review };
export const WatchContext = createContext<{
  busy: boolean;
  current?: Watch;
  update: (options: object) => void;
}>({ busy: false, update: () => {} });
export function WatchButton({
  settings,
  mask,
  baseline,
}: {
  settings: Settings;
  mask: number;
  baseline: number;
}) {
  const [confirming, confirmReplace] = useState(false);
  const { current, update, busy } = useContext(WatchContext);
  const source = settings.plan?.source;
  if (!source?.review) return null;
  const safe = snapshot({
    ...settings,
    comparison: { proposal: mask, baseline },
  });
  const matches = current?.source.id === source.id;
  return (
    <div className="watchStart">
      <button
        className="outline"
        disabled={busy}
        onClick={() => {
          if (current && !confirming) {
            confirmReplace(true);
            return;
          }
          confirmReplace(false);
          update({ start: { ...safe, plan: { ...safe.plan, source } } });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        <Radio />
        {confirming
          ? "Confirm replacement"
          : current
            ? matches
              ? "Update watch baseline"
              : "Replace watched workflow"
            : "Watch this workflow"}
      </button>
      {confirming && (
        <button onClick={() => confirmReplace(false)}>Cancel</button>
      )}
      <small>
        Save this policy and check Jira when FlowProof opens and every minute
        while visible. One watch per account.
      </small>
    </div>
  );
}
export function WatchProvider({
  open,
  children,
}: {
  open: (s: Settings) => void;
  children: React.ReactNode;
}) {
  const [data, set] = useState<State | null>(null),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [checked, time] = useState("");
  const running = useRef(false);
  const update = useCallback(async (options: object = {}) => {
    if (running.current || window.self === window.top) return;
    running.current = true;
    wait(true);
    try {
      const result = await invoke<State | null>("monitor", options);
      set(result);
      warn("");
      time(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    } catch {
      warn(
        "Workflow check unavailable. Verify access, the required stage and the latest Jira version. Reimport before setting a new baseline.",
      );
    } finally {
      running.current = false;
      wait(false);
    }
  }, []);
  useEffect(() => {
    void update();
  }, [update]);
  useEffect(() => {
    if (!data && !error) return;
    const poll = () => {
      if (!document.hidden) void update();
    };
    const id = setInterval(poll, 60000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [data, error, update]);
  const [removing, askRemove] = useState(false);
  const r = data?.result;
  function downloadReview() {
    if (!r || !data) return;
    const lines = [
      "FlowProof | Workflow change review",
      r.blocked
        ? "HOLD · investigate before release"
        : "VERIFY · live permissions and rules still need review",
      "Run #" + r.settings.seed + " · " + r.settings.count + " generated cases",
      r.bypass ? "New bypass found" : "No new bypass found",
      r.lost ? "Reviewed route lost" : "No reviewed route lost",
      r.partial
        ? "Simulation samples are partial. Full graph compared."
        : "Structural comparison only.",
      "Modeled failures: " + r.previous + " before, " + r.failed + " now.",
      "New transition links: " + r.addedEdges,
      "",
      "Reviewer checklist",
      "[ ] Confirm every intended completion path visits the required stage.",
      "[ ] Test one requester and one independent approver in an isolated project.",
      "[ ] Confirm the automation trigger, actor and destination in the audit log.",
      "[ ] Rerun after the change. Investigate any remaining unverified behavior.",
      "",
      "Bounded path comparison only. Automation effects and policy settings come from the watch. No Jira settings changed by this check.",
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([lines.join("\n")], { type: "text/plain" }),
    );
    a.download = "flowproof-review-" + r.settings.seed + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return (
    <WatchContext.Provider value={{ current: data?.contract, busy, update }}>
      {error ? (
        <div className="watchPanel alert" role="alert">
          {error}
          <button disabled={busy} onClick={() => update()}>
            Retry
          </button>
          <button
            disabled={busy}
            onClick={() => {
              if (removing) {
                askRemove(false);
                update({ stop: true });
              } else askRemove(true);
            }}
          >
            {removing ? "Confirm removal" : "Remove watch"}
          </button>
        </div>
      ) : (
        r &&
        data && (
          <div
            className={
              "watchPanel " + (r.blocked ? "alert" : r.changed ? "changed" : "")
            }
          >
            <div aria-live="polite">
              <strong>
                <span className="watchStatus">
                  {r.blocked ? (
                    <ShieldAlert />
                  ) : r.changed ? (
                    <GitPullRequestArrow />
                  ) : (
                    <Radio />
                  )}
                  {r.blocked
                    ? "Hold release"
                    : r.changed
                      ? "Workflow changed"
                      : "Watching Jira"}
                </span>
                {r.settings.plan?.name}
              </strong>
              <small>
                {checked} · {r.settings.count.toLocaleString()} scenarios
                checked · {r.failed} modeled failures · Review stage:{" "}
                {r.reviewName}
              </small>
              {r.partial && (
                <small>
                  Full graph compared · Simulation samples omit repeated or
                  excess paths
                </small>
              )}
              {r.changed && (
                <p>
                  {r.bypass ? "New bypass detected" : "No new bypass"} ·{" "}
                  {r.lost ? "Reviewed route lost" : "No reviewed routes lost"}
                  {r.route && (
                    <b>
                      {r.route.join(" → ")} skips {r.reviewName}
                    </b>
                  )}
                  {r.transitions.map((e, i) => (
                    <span className="newEdge" key={i}>
                      Added · {e.name} · {e.from} → {e.to}
                    </span>
                  ))}
                  {r.addedEdges > 10 && (
                    <span>Plus {r.addedEdges - 10} additional links</span>
                  )}
                </p>
              )}
            </div>
            <div className="runActions">
              <button
                className="outline"
                disabled={busy}
                onClick={() => update()}
              >
                <RefreshCw />
                {busy ? "Checking…" : "Check now"}
              </button>
              <button
                className="primary"
                onClick={() => {
                  const s = r.settings;
                  open(
                    r.caseId && r.route
                      ? {
                          ...s,
                          point: {
                            baseline: 0,
                            mask: s.comparison?.proposal ?? 7,
                            fork: 0,
                            scenario: r.caseId,
                            event: r.route.length,
                          },
                        }
                      : s,
                  );
                }}
              >
                {r.caseId ? "Replay new bypass" : "Open current tests"}
              </button>
              <details>
                <summary>Manage</summary>
                <div>
                  <p>
                    While visible, FlowProof rereads Jira every minute. It
                    regenerates cases with your seed on current routes.
                    Automation effects stay fixed. Permissions and triggers
                    require review.
                  </p>
                  <button
                    onClick={() => {
                      const a = document.createElement("a");
                      a.download = "flowproof-watch.json";
                      a.href = URL.createObjectURL(
                        new Blob([JSON.stringify(data.contract)], {
                          type: "application/json",
                        }),
                      );
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                    }}
                  >
                    <Download />
                    Download CI baseline
                  </button>
                  <button onClick={downloadReview}>
                    Download review notes
                  </button>
                  <small>
                    Private workflow and stage IDs included. Run{" "}
                    <code>bun run check:jira flowproof-watch.json</code> with
                    Jira credentials in CI.
                  </small>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (removing) {
                        askRemove(false);
                        update({ stop: true });
                      } else askRemove(true);
                    }}
                  >
                    {removing ? "Confirm removal" : "Stop watching"}
                  </button>
                  {removing && (
                    <button onClick={() => askRemove(false)}>Cancel</button>
                  )}
                </div>
              </details>
            </div>
          </div>
        )
      )}
      {children}
    </WatchContext.Provider>
  );
}
