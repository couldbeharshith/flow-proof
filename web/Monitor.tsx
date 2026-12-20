import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { Radio, RefreshCw, Download } from "lucide-react";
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
          if (
            current &&
            !window.confirm(
              "Replace your watched workflow and its reference tests with this version?",
            )
          )
            return;
          update({ start: { ...safe, plan: { ...safe.plan, source } } });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        <Radio />
        {current
          ? matches
            ? "Update watch baseline"
            : "Replace watched workflow"
          : "Watch this workflow"}
      </button>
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
  const r = data?.result;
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
              if (confirm("Remove saved watch?")) update({ stop: true });
            }}
          >
            Remove watch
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
                <Radio />{" "}
                {r.blocked
                  ? "Release blocked"
                  : r.changed
                    ? "Workflow changed"
                    : "Watching Jira"}{" "}
                · {r.settings.plan?.name}
              </strong>
              <small>
                {checked} · {r.settings.count.toLocaleString()} scenarios
                checked · {r.failed} proposal failures · Review stage:{" "}
                {r.reviewName}
              </small>
              {r.changed && (
                <p>
                  {r.bypass} new bypasses · {r.lost} reviewed routes lost ·{" "}
                  {r.added} new routes{r.route && <b>{r.route.join(" → ")}</b>}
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
                  <small>
                    Private workflow and stage IDs included. Run{" "}
                    <code>bun run check:jira flowproof-watch.json</code> with
                    Jira credentials in CI.
                  </small>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          "Stop watching this workflow and remove its saved baseline?",
                        )
                      )
                        update({ stop: true });
                    }}
                  >
                    Stop watching
                  </button>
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
