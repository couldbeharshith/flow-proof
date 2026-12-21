import api, { route } from "@forge/api";
import { kvs } from "@forge/kvs";
import { gzipSync, gunzipSync } from "node:zlib";
import { decodeWorkflow, digest } from "./workflow";
import {
  ancestor,
  changes,
  copyPayload,
  edit,
  hash,
  merge,
  verify,
  type Index,
  type Raw,
  type Entry,
  type View,
} from "./versions";
const empty = (): Index => ({ heads: {}, tags: {}, log: [] });
async function json(res: {
  ok: boolean;
  status: number;
  json: () => Promise<any>;
}) {
  if (!res.ok)
    throw Error(
      "Jira returned " +
        res.status +
        ". Check permissions, workflow name and configuration.",
    );
  return res.json() as Promise<any>;
}
async function access() {
  const jira = api.asUser();
  const result = await json(
    await jira.requestJira(
      route`/rest/api/3/mypermissions?permissions=ADMINISTER`,
    ),
  );
  if (!result.permissions?.ADMINISTER?.havePermission)
    throw Error("Jira administration required for shared version history.");
  return jira;
}
async function read(id: string) {
  const jira = await access();
  if (!/^[a-zA-Z0-9-]{5,90}$/.test(id)) throw Error("Choose a workflow");
  const data: Raw = await json(
    await jira.requestJira(route`/rest/api/3/workflows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowIds: [id] }),
    }),
  );
  if (data.workflows?.length !== 1 || data.workflows[0].id !== id)
    throw Error("Workflow no longer available");
  verify(data);
  return data;
}
const refName = (v: unknown) => {
  if (
    typeof v !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,47}$/.test(v) ||
    v in Object.prototype
  )
    throw Error("Use a short branch or tag name without spaces");
  return v;
};
export async function versions(
  p: any,
  user: string,
): Promise<View & { created?: string }> {
  if (!user || typeof p.id !== "string") throw Error("Sign in to Jira");
  const live = await read(p.id),
    revision = hash(live);
  const key = "vc2:" + p.id + ":";
  async function get(n: number) {
    if (!Number.isInteger(n) || n < 1) throw Error("Invalid version");
    const compressed = await kvs.get<string>(key + n);
    if (!compressed) return;
    return JSON.parse(
      gunzipSync(Buffer.from(compressed, "base64")).toString(),
    ) as Entry;
  }
  let num = (await kvs.get<number>(key + "latest")) ?? 0;
  let latest = num ? await get(num) : undefined;
  if (num && !latest) throw Error("History unavailable");
  for (;;) {
    const entry = await get(num + 1);
    if (!entry) break;
    latest = entry;
    num++;
  }
  const index = latest?.index ?? empty();
  const branch = refName(p.branch ?? "main"),
    head = index.heads[branch] ?? 0;
  const entry = async (n: number) => {
    if (n === 0) return live;
    if (!Number.isInteger(n) || !index.log[n - 1])
      throw Error("Version not found");
    const entry = n === num ? latest : await get(n);
    if (!entry || hash(entry.data) !== index.log[n - 1].hash)
      throw Error("Cannot verify version");
    return entry.data;
  };
  let selected = p.selected ?? head,
    data = await entry(selected),
    conflicts: string[] = [],
    created;
  const op = p.op ?? "read";
  let reference = p.compare ?? index.log[selected - 1]?.parents[0] ?? selected;
  if (op !== "read" && (p.tip !== num || p.revision !== revision))
    throw Error("History or Jira changed. Refresh before reviewing again.");
  if (op === "copy") {
    if (
      !selected ||
      !p.confirm ||
      p.confirm !== index.log[selected - 1].hash ||
      typeof p.name !== "string" ||
      !p.name.trim() ||
      p.name.length > 120
    )
      throw Error("Review the selected copy first");
    const payload = copyPayload(data, p.name.trim());
    const send = (body: any) => ({
      method: "POST" as const,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const jira = api.asUser();
    const validation = await json(
      await jira.requestJira(
        route`/rest/api/3/workflows/create/validation`,
        send({ payload }),
      ),
    );
    if (!Array.isArray(validation.errors) || validation.errors.length)
      throw Error(
        "Jira validation failed. Check the copy name, statuses and rules.",
      );
    const result = await json(
      await jira.requestJira(
        route`/rest/api/3/workflows/create`,
        send(payload),
      ),
    );
    created = result.workflows?.[0]?.name;
    if (created !== payload.workflows[0].name)
      throw Error("Check Jira for the copy before trying again.");
  } else if (op !== "read") {
    const parents = head ? [head] : [];
    let title = String(p.message ?? "").trim();
    let target = branch;
    if (op === "capture") {
      if (!head && num) throw Error("Select an existing branch");
      data = live;
    } else if (!selected || !head) throw Error("Save a baseline first");
    else if (op === "branch") {
      target = refName(p.name);
      if (index.heads[target]) throw Error("Branch exists");
      parents[0] = selected;
      title = "Branch from v" + selected;
    } else if (op === "tag") {
      const tag = refName(p.name);
      if (index.tags[tag]) throw Error("Tag exists");
      index.tags[tag] = num + 1;
      parents[0] = selected;
      title = "Tag " + tag + " at v" + selected;
      target = index.log[selected - 1].branch;
    } else if (op === "revert") {
      if (head === selected) throw Error("Already at this version");
      title = "Restore v" + selected + " · " + title;
    } else if (op === "edit") {
      if (head !== selected)
        throw Error("Edit the branch tip or create a branch here");
      data = edit(data, p.edit);
    } else if (op === "merge" || op === "preview") {
      if (branch === "main" || head !== selected)
        throw Error("Select a branch tip to merge");
      const main = index.heads.main;
      const base = ancestor(index.log, main, head);
      if (base === head) throw Error("Already merged");
      const result = merge(
        await entry(base),
        await entry(main),
        data,
        p.choices,
      );
      data = result.data;
      conflicts = result.conflicts;
      reference = main;
      if (op === "merge" && conflicts.length)
        throw Error("Resolve all conflicts first");
      if (op === "merge" && p.confirm !== hash(data))
        throw Error("Preview the merge first");
      target = "main";
      parents.splice(0, 1, main, head);
    } else throw Error("Unknown action");
    if (op !== "preview") {
      if (!title || title.length > 180)
        throw Error("Enter a change summary of up to 180 characters");
      const fingerprint = hash(data);
      if (
        (op === "capture" || op === "edit") &&
        index.log[head - 1]?.hash === fingerprint
      )
        throw Error("No configuration changes to commit");
      reference = parents[0] ?? num + 1;
      selected = ++num;
      index.log.push({
        id: num,
        branch: target,
        parents,
        time: Date.now(),
        author: digest(user).slice(0, 8),
        message: title,
        hash: fingerprint,
        source: op === "revert" ? p.selected : undefined,
      });
      if (op !== "tag") index.heads[target] = num;
      const compressed = gzipSync(JSON.stringify({ data, index })).toString(
        "base64",
      );
      if (compressed.length > 220000)
        throw Error("Version exceeds the installation storage limit");
      try {
        await kvs.set(key + num, compressed, { keyPolicy: "FAIL_IF_EXISTS" });
      } catch {
        throw Error("Could not commit. Refresh history before retrying.");
      }
      latest = { index, data };
      await kvs.set(key + "latest", num).catch(() => {});
    }
  }
  const original = await entry(reference);
  return {
    ...index,
    selected,
    current: decodeWorkflow(data),
    original: decodeWorkflow(original),
    changes: changes(original, data),
    live: hash(data) === revision,
    revision,
    id: p.id,
    conflicts,
    created,
    preview: hash(data),
  } as View & { created?: string };
}
