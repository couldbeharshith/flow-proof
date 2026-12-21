import { differences } from "../src/routeDiff";
import { useState } from "react";
import {
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  ArrowRight,
  RefreshCw,
  History,
  Plus,
  Check,
  RotateCcw,
  Tag,
  FlaskConical,
} from "lucide-react";
import type { Workflow } from "../src/model";
import { paths } from "../src/import";
import type { View } from "../src/versions";
import { invoke } from "./main";
import "./versions.css";

function Routes({ workflow, review }: { workflow: Workflow; review: string }) {
  const items = paths(workflow, review);
  return (
    <div className="versionRoutes">
      {items.slice(0, 5).map((path, i) => (
        <div key={i} className={review && !path.reviewed ? "skip" : ""}>
          {path.names.map((n, j) => (
            <span key={j}>
              {j > 0 && <ArrowRight />}
              <b>{n}</b>
            </span>
          ))}
          {review && (
            <small>{path.reviewed ? "Via review" : "Skips review"}</small>
          )}
        </div>
      ))}
      {items.length > 5 && (
        <small>+ {items.length - 5} more sampled paths</small>
      )}
      {!items.length && "No completion route found"}
    </div>
  );
}
export function Versions({
  test,
}: {
  test: (workflow: Workflow, review: string) => void;
}) {
  const [list, options] = useState<string[]>([]),
    [name, set] = useState(""),
    [v, load] = useState<View>(),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [branch, pick] = useState("main"),
    [mode, panel] = useState(""),
    [message, write] = useState(""),
    [review, gate] = useState(""),
    [base, compare] = useState<number>(),
    [edit, change] = useState({
      id: "",
      from: "",
      to: "",
      name: "",
      remove: false,
    }),
    [choices, resolve] = useState<Record<string, string>>({});
  function start(m: string) {
    panel(m);
    write("");
    say("");
    change({ id: "", from: "", to: "", name: "", remove: false });
    resolve({});
  }
  async function act(op = "read", more: Record<string, unknown> = {}) {
    wait(true);
    say("");
    try {
      if (op === "browse") {
        options(await invoke<string[]>("workflows", {}));
        return;
      }
      let id = v?.id;
      if (op === "open") {
        const w = await invoke<Workflow>("workflow", { name: name.trim() });
        id = w.origin?.id;
        if (!id) throw Error("No workflow identifier available");
      }
      const b = String(more.branch ?? branch);
      const res = await invoke<View>("versions", {
        op: op === "open" ? "read" : op,
        id,
        branch: b,
        selected: op === "open" ? undefined : v?.selected,
        revision: v?.revision,
        tip: v?.log.length,
        message,
        name: message,
        edit,
        choices,
        confirm: op === "copy" ? v?.log[v.selected - 1]?.hash : v?.preview,
        ...more,
      });
      load(res);
      pick(op === "branch" ? message : op === "merge" ? "main" : b);
      compare(
        op === "preview"
          ? res.heads.main
          : typeof more.compare === "number"
            ? more.compare
            : undefined,
      );
      if (!res.current.nodes.some((n) => n.id === review && !n.done)) gate("");
      if (op === "preview") {
        panel("merge");
        write("Merge " + b + " into main");
        return;
      }
      start("");
      if (res.created) say("Created unassigned Jira workflow · " + res.created);
    } catch (err) {
      say(
        String(err)
          .replace(/^.*?Error:\s*/, "")
          .slice(0, 200),
      );
    } finally {
      wait(false);
    }
  }
  const names = (w: Workflow) =>
    w.nodes.map((n) => (
      <option value={n.id} key={n.id}>
        {n.name}
      </option>
    ));
  const tip = v?.heads[branch] ?? 0,
    selected = v?.selected ?? 0;
  const original = base ?? v?.log[selected - 1]?.parents[0] ?? selected;
  const preview = mode === "merge";
  const actions: Record<string, string> = {
    branch: "Create branch",
    tag: "Create tag",
    edit: "Commit change",
    capture: "Commit Jira version",
    revert: "Restore to branch",
    copy: "Create Jira copy",
    merge: "Merge into main",
  };
  const select = (id: number, b = branch) =>
    act("read", { selected: id, branch: b });
  return (
    <fieldset className="vc" disabled={busy} aria-busy={busy}>
      <div className="vtitle">
        <h1>Version control</h1>
        {v && (
          <button
            onClick={() => {
              load(undefined);
              pick("main");
              gate("");
              start("");
            }}
          >
            Switch workflow
          </button>
        )}
      </div>
      {!v ? (
        <section className="vstart">
          <GitBranch size={28} />
          <h2>Track a Jira workflow</h2>
          <p>
            Compare revisions, test a branch and restore a reviewed copy.
            History is shared with Jira administrators.
          </p>
          <div className="vrow">
            <label>
              Workflow
              {list.length ? (
                <select value={name} onChange={(e) => set(e.target.value)}>
                  <option value="">Select a workflow</option>
                  {list.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              ) : (
                <input
                  placeholder="Exact Jira workflow name"
                  value={name}
                  onChange={(e) => set(e.target.value)}
                />
              )}
            </label>
            <button onClick={() => act("browse")}>Browse</button>
            <button
              className="primary"
              disabled={!name.trim()}
              onClick={() => act("open")}
            >
              Open history <ArrowRight />
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="vbar">
            <h2>{v.current.name}</h2>
            <span>
              {preview
                ? "Merge preview"
                : v.live
                  ? "Matches Jira"
                  : "Differs from Jira"}
            </span>
            <button
              title="Refresh"
              onClick={() => act("read", { selected: null })}
            >
              <RefreshCw /> Refresh
            </button>
          </div>
          <div className="vgrid">
            <section className="vlog">
              <div className="vrow">
                <GitBranch />
                <select
                  aria-label="Branch"
                  value={branch}
                  onChange={(e) =>
                    select(v.heads[e.target.value], e.target.value)
                  }
                >
                  {Object.keys(v.heads).length ? (
                    Object.keys(v.heads).map((k) => (
                      <option key={k}>{k}</option>
                    ))
                  ) : (
                    <option>main</option>
                  )}
                </select>
              </div>
              <button
                disabled={
                  preview || (!!tip && v.log[tip - 1]?.hash === v.revision)
                }
                onClick={() => start("capture")}
              >
                <Plus />
                {tip ? "Capture Jira changes" : "Save baseline"}
              </button>
              <h3>
                <History /> History · {v.log.length}
              </h3>
              {!tip && (
                <p>Save the current Jira version to start tracking changes.</p>
              )}
              {[...v.log].reverse().map((c) => (
                <button
                  key={c.id}
                  className={selected === c.id ? "picked" : ""}
                  onClick={() => select(c.id, c.branch)}
                >
                  <GitCommitHorizontal />
                  <span>
                    <b>
                      v{c.id} · {c.message}
                    </b>
                    <small>
                      {c.branch} · {new Date(c.time).toLocaleDateString()} ·{" "}
                      {c.author}
                    </small>
                    <small>
                      {c.hash.slice(0, 8)}{" "}
                      {c.parents.length > 0
                        ? "← " + c.parents.map((n) => "v" + n).join(" + ")
                        : ""}
                    </small>
                  </span>
                </button>
              ))}
              {!!Object.keys(v.tags).length && (
                <>
                  <h3>
                    <Tag /> Tags
                  </h3>
                  {Object.entries(v.tags).map(([k, n]) => (
                    <button
                      key={k}
                      onClick={() => select(n, v.log[n - 1].branch)}
                    >
                      {k} · v{n}
                    </button>
                  ))}
                </>
              )}
            </section>
            <section className="vmain">
              <div className="vbar">
                <h2>
                  {preview
                    ? branch + " → main"
                    : selected
                      ? "v" + selected + " · " + v.log[selected - 1].message
                      : "Current Jira workflow"}
                </h2>
                <button
                  className="primary"
                  disabled={
                    !review ||
                    !!v.conflicts.length ||
                    !paths(v.current, review).length
                  }
                  onClick={() =>
                    test(
                      {
                        ...v.current,
                        origin: undefined,
                        name:
                          v.current.name +
                          " · " +
                          (preview
                            ? "Merge"
                            : selected
                              ? "v" + selected
                              : "Jira"),
                      },
                      review,
                    )
                  }
                >
                  <FlaskConical />
                  Test this version
                </button>
              </div>
              {!!selected && !preview && (
                <div className="vtools">
                  <button onClick={() => start("branch")}>
                    <GitBranch />
                    Branch
                  </button>
                  <button onClick={() => start("tag")}>
                    <Tag />
                    Tag
                  </button>
                  {selected === tip && (
                    <button onClick={() => start("edit")}>
                      Edit transitions
                    </button>
                  )}
                  {branch !== "main" && selected === tip && (
                    <button onClick={() => act("preview", { choices: {} })}>
                      <GitMerge />
                      Review merge
                    </button>
                  )}
                  {selected !== tip && (
                    <button onClick={() => start("revert")}>
                      <RotateCcw />
                      Restore to branch
                    </button>
                  )}
                  <button onClick={() => start("copy")}>Restore in Jira</button>
                </div>
              )}
              {mode && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    act(preview && v.conflicts.length ? "preview" : mode);
                  }}
                >
                  <h3>{actions[mode]}</h3>
                  {mode === "edit" && (
                    <>
                      <label>
                        Transition
                        <select
                          value={edit.id}
                          onChange={(e) => {
                            const id = e.target.value,
                              t = v.current.edges.find(
                                (t) => t.transitionId === id,
                              );
                            change({
                              id,
                              name: t?.name ?? "",
                              from: t?.from ?? "",
                              to: t?.to ?? "",
                              remove: false,
                            });
                          }}
                        >
                          <option value="">Add transition</option>
                          {v.current.edges
                            .filter(
                              (e) =>
                                e.from !== "*" &&
                                e.from !== "start" &&
                                v.current.edges.filter(
                                  (t) => t.transitionId === e.transitionId,
                                ).length === 1,
                            )
                            .map((t) => (
                              <option
                                key={t.transitionId}
                                value={t.transitionId}
                              >
                                {t.name}
                              </option>
                            ))}
                        </select>
                      </label>
                      {edit.id && (
                        <label className="vremove">
                          <input
                            type="checkbox"
                            checked={edit.remove}
                            onChange={(e) =>
                              change({ ...edit, remove: e.target.checked })
                            }
                          />
                          Remove this transition
                        </label>
                      )}
                      {!edit.remove && (
                        <div className="vrow">
                          <label>
                            From
                            <select
                              required
                              value={edit.from}
                              onChange={(e) =>
                                change({ ...edit, from: e.target.value })
                              }
                            >
                              <option value="">Choose status</option>
                              {names(v.current)}
                            </select>
                          </label>
                          <label>
                            To
                            <select
                              required
                              value={edit.to}
                              onChange={(e) =>
                                change({ ...edit, to: e.target.value })
                              }
                            >
                              <option value="">Choose status</option>
                              {names(v.current)}
                            </select>
                          </label>
                          <label>
                            Transition name
                            <input
                              required
                              value={edit.name}
                              maxLength={80}
                              onChange={(e) =>
                                change({ ...edit, name: e.target.value })
                              }
                            />
                          </label>
                        </div>
                      )}
                    </>
                  )}
                  {mode === "copy" ? (
                    <p>
                      Create an unassigned global workflow from v{selected}.
                      Jira validates the copy. The original and its project
                      assignments stay unchanged.
                    </p>
                  ) : (
                    <p>
                      {preview ? "Review the combined changes below. " : ""}
                      Changes stay in FlowProof. Keep secrets out of commit
                      messages and workflow rules.
                    </p>
                  )}
                  {v.conflicts.map((k) => (
                    <label key={k}>
                      {k} conflict
                      <select
                        required
                        value={choices[k] ?? ""}
                        onChange={(e) =>
                          resolve({ ...choices, [k]: e.target.value })
                        }
                      >
                        <option value="">Choose resolution</option>
                        <option value="main">Keep main</option>
                        <option value="branch">Use branch</option>
                      </select>
                    </label>
                  ))}
                  <div className="vrow">
                    <label>
                      {mode === "branch"
                        ? "Branch name"
                        : mode === "tag"
                          ? "Tag name"
                          : mode === "copy"
                            ? "New Jira workflow name"
                            : "Commit message"}
                      <input
                        required
                        maxLength={["tag", "branch"].includes(mode) ? 48 : 120}
                        value={message}
                        onChange={(e) => write(e.target.value)}
                      />
                    </label>
                    <button className="primary" disabled={!message.trim()}>
                      <Check />
                      {v.conflicts.length ? "Update preview" : actions[mode]}
                    </button>
                    <button
                      type="button"
                      onClick={() => (preview ? select(selected) : start(""))}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              {status && <p role="status">{status}</p>}
              <div className="vrow vselect">
                <label>
                  Review stage
                  <select value={review} onChange={(e) => gate(e.target.value)}>
                    <option value="">Choose review stage</option>
                    {names({
                      ...v.current,
                      nodes: v.current.nodes.filter((n) => !n.done),
                    })}
                  </select>
                </label>
                {!!selected && (
                  <label>
                    Compare with
                    <select
                      disabled={preview}
                      value={original}
                      onChange={(e) =>
                        act("read", { compare: Number(e.target.value) })
                      }
                    >
                      <option value="0">Current Jira</option>
                      {v.log.map((c) => (
                        <option key={c.id} value={c.id}>
                          v{c.id} · {c.message}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <h3>
                Completion paths <small>Sampled · permissions unverified</small>
              </h3>
              {review && (selected !== original || preview) && (
                <Risk
                  current={v.current}
                  original={v.original}
                  review={review}
                />
              )}
              {selected !== original || preview ? (
                <>
                  <small>{original ? "v" + original : "Live Jira"}</small>
                  <Routes
                    workflow={v.original}
                    review={
                      v.original.nodes.some((n) => n.id === review)
                        ? review
                        : ""
                    }
                  />
                  <small>{preview ? "Merge result" : "v" + selected}</small>
                </>
              ) : null}
              <Routes workflow={v.current} review={review} />
              <h3>Configuration changes · {v.changes.length}</h3>
              {v.changes.map((c) => (
                <div key={c.key} className="vchange">
                  <b>
                    {c.kind} · {c.label}
                  </b>
                  {c.before && <span>− {c.before}</span>}
                  {c.after && <strong>+ {c.after}</strong>}
                </div>
              ))}
              {!v.changes.length && (
                <p>
                  {selected === original
                    ? "Choose another version to compare."
                    : "Same configuration."}
                </p>
              )}
            </section>
          </div>
        </>
      )}
      {!v && status && <p role="alert">{status}</p>}
      {busy && <p role="status">Checking Jira…</p>}
    </fieldset>
  );
}

function Risk({
  current,
  original,
  review,
}: {
  current: Workflow;
  original: Workflow;
  review: string;
}) {
  function graph(w: Workflow) {
    const id = (k: string) => w.nodes.find((n) => n.id === k)?.statusId ?? k;
    return {
      done: w.nodes.filter((n) => n.done).map((n) => id(n.id)),
      links: w.edges.map((e) => [id(e.from), id(e.to)] as const),
    };
  }
  const a = graph(current),
    b = graph(original);
  const stage = current.nodes.find((n) => n.id === review)?.statusId ?? review;
  const path = (ids: string[], w: Workflow) =>
    ids
      .map((id) => w.nodes.find((n) => (n.statusId ?? n.id) === id)?.name ?? id)
      .join(" → ");
  if (!original.nodes.some((n) => (n.statusId ?? n.id) === stage && !n.done))
    return <p role="status">Review stage missing from comparison version.</p>;
  const bypass = differences(a, b, stage).get(false),
    lost = differences(b, a, stage).get(true);
  const removed = differences(b, a, stage).get(false);
  return (
    <div className="deltaNote">
      {bypass && <p className="bad">New bypass · {path(bypass, current)}</p>}
      {lost && (
        <p className="bad">Reviewed path lost · {path(lost, original)}</p>
      )}
      {removed && (
        <p className="good">Bypass removed · {path(removed, original)}</p>
      )}
      {!lost && !bypass && !removed && (
        <p>No new bypass or lost review path detected.</p>
      )}
    </div>
  );
}
