import { Versions } from "./Versions";
import { GitBranch } from "lucide-react";
import { WatchProvider } from "./Monitor";
import { Testing } from "./Testing";
import { SuiteSetup } from "./SuiteSetup";
import type { Plan } from "../src/import";
import type { Settings } from "../src/model";
import { FlaskConical } from "lucide-react";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  History,
  Network,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Backtest } from "./Backtest";
import { Studio } from "./Studio";
import { Live } from "./Tools";
import { Vault } from "./Vault";
import "@fontsource-variable/inter/index.css";
import "./style.css";

export async function invoke<T>(name: string, data: object): Promise<T> {
  if (window.self === window.top)
    throw Error("Open FlowProof from Apps in Jira to read your work.");
  const value = await (
    await import("@forge/bridge")
  ).invoke<T>(name, data as Record<string, unknown>);
  return value && typeof value === "object" && "body" in value
    ? (value.body as T)
    : value;
}
const tabs = [
  "Review history",
  "Workflow paths",
  "Work item",
  "Workflow tests",
  "Versions",
];
function Evidence({ issue }: { issue: string }) {
  const [result, set] = useState<{
    state: string;
    summary: string;
    status: string;
  }>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    let active = true;
    invoke<{ state: string; summary: string; status: string }>("review", {
      key: issue,
    })
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [issue]);
  if (!result)
    return (
      <p role="status">
        {failed
          ? "Cannot read this issue. Check the key and your Jira permissions."
          : "Checking completion history…"}
      </p>
    );
  return (
    <section className="itemSummary">
      <div>
        <small>
          {issue} · {result.status}
        </small>
        <h2>{result.summary}</h2>
      </div>
      <b className={result.state.startsWith("Independent") ? "good" : "bad"}>
        {result.state}
      </b>
    </section>
  );
}
function App() {
  const [version, checkout] = useState<{
    workflow: import("../src/model").Workflow;
    review: string;
  }>();
  const [launchId, launch] = useState(0);
  const [plan, attach] = useState<Plan>(),
    [suite, runSuite] = useState<Settings>();
  const [page, go] = useState(3),
    [key, set] = useState(""),
    [issue, inspect] = useState(""),
    [revision, refresh] = useState(0);
  const reload = () => refresh((n) => n + 1);
  function open(id: string) {
    set(id);
    reload();
    inspect(id);
    go(2);
    window.scrollTo(0, 0);
  }
  return (
    <>
      <header>
        <strong>
          <Layers />
          FlowProof
        </strong>
        <nav aria-label="FlowProof">
          {[3, 4, 1, 0, 2].map((i) => {
            const t = tabs[i];
            const Icon = [
              History,
              Network,
              ShieldCheck,
              FlaskConical,
              GitBranch,
            ][i];
            return (
              <button
                key={t}
                className={i === page ? "active" : ""}
                aria-current={i === page ? "page" : undefined}
                onClick={() => go(i)}
              >
                <Icon />
                {t}
              </button>
            );
          })}
        </nav>
      </header>
      <main>
        <WatchProvider
          open={(s) => {
            runSuite(s);
            launch((v) => v + 1);
            go(3);
            window.scrollTo(0, 0);
          }}
        >
          <div hidden={page !== 3}>
            {suite ? (
              <Testing
                key={launchId}
                initial={suite}
                active={page === 3}
                configure={() => {
                  runSuite(undefined);
                  window.scrollTo(0, 0);
                }}
              />
            ) : (
              <SuiteSetup
                plan={plan}
                clear={() => attach(undefined)}
                browse={() => go(1)}
                launch={(s) => {
                  runSuite(s);
                  window.scrollTo(0, 0);
                }}
              />
            )}
          </div>
          <div hidden={page !== 4}>
            <Versions
              test={(workflow, review) => {
                checkout({ workflow, review });
                go(1);
                window.scrollTo(0, 0);
              }}
            />
          </div>
          <div hidden={page !== 0}>
            <Backtest inspect={open} />
          </div>
          <div hidden={page !== 1}>
            <h1>Inspect a Jira workflow</h1>
            <p className="intro">
              Check how work can reach completion and identify paths that need
              closer review.
            </p>
            <Studio
              key={JSON.stringify(version)}
              initial={version}
              apply={(p) => {
                attach(p);
                runSuite(undefined);
                go(3);
                window.scrollTo(0, 0);
              }}
            />
          </div>
          <div hidden={page !== 2}>
            <h1>Inspect a work item</h1>
            <p className="intro">
              Review dependencies, check sensitive links and create a protected
              follow-up.
            </p>
            <form
              className="runActions"
              onSubmit={(e) => {
                e.preventDefault();
                open(key);
              }}
            >
              <label>
                Jira issue key
                <input
                  required
                  value={key}
                  pattern="[A-Z][A-Z0-9_]*-[0-9]+"
                  onChange={(e) => {
                    set(e.target.value.toUpperCase().trim());
                    inspect("");
                  }}
                />
              </label>
              <button className="primary">
                Inspect <ArrowRight />
              </button>
            </form>
            {issue && (
              <>
                <Evidence
                  key={"review" + issue + ":" + revision}
                  issue={issue}
                />
                <div className="columns" key={issue}>
                  <Live key={revision} issue={issue} />
                  <section>
                    <h2>ContextVault</h2>
                    <Vault refresh={reload} issue={issue} />
                  </section>
                </div>
              </>
            )}
          </div>
        </WatchProvider>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
