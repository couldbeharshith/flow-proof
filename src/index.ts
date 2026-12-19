import api, { route } from "@forge/api";
import { kvs, WhereConditions } from "@forge/kvs";
import { randomUUID } from "node:crypto";
import Resolver from "@forge/resolver";
import {
  run,
  sample,
  replay,
  titles,
  guards,
  Workflow,
  generate,
} from "./model";
const resolver = new Resolver();
async function json(
  response: Response | { ok: boolean; status: number; json(): Promise<any> },
) {
  if (!response.ok)
    throw new Error(
      "Atlassian returned " +
        response.status +
        ". Check access and the Jira key.",
    );
  return response.json();
}
resolver.define("workflows", async () => {
  const names: string[] = [];
  for (let start = 0; start < 1000;) {
    const data = await json(
      await api
        .asUser()
        .requestJira(
          route`/rest/api/3/workflows/search?maxResults=50&startAt=${start}`,
        ),
    );
    const items = data.values ?? [];
    names.push(...items.map((w: any) => w.name).filter(Boolean));
    start += items.length;
    if (!items.length || data.isLast || start >= data.total) break;
  }
  return [...new Set(names)];
});
resolver.define("workflow", async ({ payload }) => {
  const data = await json(
    await api.asUser().requestJira(route`/rest/api/3/workflows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowNames: [payload.name] }),
    }),
  );
  const w = data.workflows?.[0];
  if (!w) throw Error("Workflow unavailable");
  const result: Workflow = {
    name: w.name,
    nodes: w.statuses.map((item: any) => {
      const status = data.statuses.find(
        (s: any) => s.statusReference === item.statusReference,
      );
      return {
        id: item.statusReference,
        name: status?.name ?? item.statusReference,
        done: status?.statusCategory === "DONE",
      };
    }),
    edges: w.transitions.flatMap((t: any) =>
      (t.type === "INITIAL"
        ? ["start"]
        : t.type === "GLOBAL"
          ? ["*"]
          : (t.links ?? []).map((l: any) => l.fromStatusReference)
      ).map((from: string) => ({
        from,
        to: t.toStatusReference,
        name: t.name,
      })),
    ),
  };
  return result;
});
resolver.define("graph", async ({ payload, context }) => {
  const issue = await json(
    await api
      .asUser()
      .requestJira(
        route`/rest/api/3/issue/${payload.key}?fields=project,parent,issuelinks`,
      ),
  );
  const result = await json(
    await api
      .asUser()
      .requestTeamworkGraph(
        "query FlowProof_dependencies($id: ID!) { jiraWorkItemHierarchy(id: $id) { edges { node { ... on JiraWorkItem { id } } } } }",
        { id: "ari:cloud:jira:" + context.cloudId + ":issue/" + issue.id },
      ),
  );
  if (!result.data?.jiraWorkItemHierarchy)
    throw Error(
      "Graph unavailable · " +
        (result.errors?.[0]?.message?.slice(0, 200) ??
          Object.keys(result).join(", ")),
    );
  const ids: string[] = result.data.jiraWorkItemHierarchy.edges
    .map((e: any) => e.node?.id?.split("/").pop())
    .filter((id: string) => /^\d+$/.test(id));
  if (!ids.length) return [];
  const related = await json(
    await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jql: "id in (" + ids.join(",") + ")",
        fields: ["assignee", "status"],
      }),
    }),
  );
  return related.issues
    .filter(
      (i: any) =>
        issue.fields.parent?.key === i.key ||
        issue.fields.issuelinks?.some(
          (link: any) =>
            link.inwardIssue?.key === i.key && link.type.name === "Blocks",
        ),
    )
    .map((i: any) =>
      [
        i.key,
        i.fields.status.name,
        i.fields.assignee?.displayName ?? "Unassigned",
      ].join(" · "),
    );
});
type Receipt = { state: string; key?: string };
resolver.define("sampleRequest", async ({ payload, context }) => {
  const projectKey = String(payload.project);
  if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(projectKey) || !context.accountId)
    throw Error("Enter a valid Jira project key.");
  const { permissions } = await json(
    await api
      .asUser()
      .requestJira(
        route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=CREATE_ISSUES,ASSIGN_ISSUES,TRANSITION_ISSUES,BROWSE_PROJECTS`,
      ),
  );
  if (
    ![
      "CREATE_ISSUES",
      "ASSIGN_ISSUES",
      "TRANSITION_ISSUES",
      "BROWSE_PROJECTS",
    ].every((p) => permissions[p]?.havePermission)
  )
    throw Error(
      "This project requires permission to view, create, assign and transition tasks.",
    );
  const r = await json(
    await api.asApp().requestJira(route`/rest/api/3/issue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          issuetype: { name: "Task" },
          summary: "[FlowProof demo] Review fictional vendor payment",
          labels: [
            "flowproof-demo",
            ...(payload.restricted ? ["flowproof-restricted"] : []),
          ],
          assignee: { accountId: context.accountId },
        },
      }),
    }),
  );
  return r.key;
});
async function protect(key: string, history = false) {
  if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(key)) throw Error("Invalid issue key");
  const jira = api.asUser();
  const issue = await json(
    await jira.requestJira(
      route`/rest/api/3/issue/${key}?fields=project,labels,status,reporter,assignee`,
    ),
  );
  const f = issue.fields;
  const prefix = "attempt:" + issue.id + ":";
  const id = "processing:" + issue.id;
  if (history) {
    const result = await kvs
      .query()
      .where("key", WhereConditions.beginsWith(prefix))
      .limit(25)
      .getMany<Receipt>();
    const attempts = result.results.map((item) => item.value);
    const current = await kvs.get<Receipt>(id);
    if (current && ["Pending", "Uncertain"].includes(current.state)) {
      const matches = await json(
        await jira.requestJira(route`/rest/api/3/search/jql`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jql:
              "project = " +
              f.project.id +
              ' AND labels = "flowproof-' +
              issue.id +
              '"',
            fields: ["summary"],
            maxResults: 2,
          }),
        }),
      );
      const found = matches.issues;
      if (
        found.length === 1 &&
        found[0].fields.summary === "[FlowProof demo] Process " + issue.key
      ) {
        const recovered = { state: "Reconciled", key: found[0].key };
        await kvs.set(id, recovered);
        attempts.unshift(recovered);
      } else
        attempts.unshift({
          state: "Unresolved · verify in Jira before retrying",
        });
    } else if (current)
      attempts.unshift({ ...current, state: "Operation · " + current.state });
    return attempts;
  }
  async function log(receipt: Receipt) {
    const now = Date.now();
    await kvs.set(
      prefix + (9999999999999 - now) + ":" + randomUUID(),
      { ...receipt, at: now },
      { ttl: { unit: "DAYS", value: 30 } },
    );
    return receipt;
  }
  if (
    !f.labels.includes("flowproof-demo") ||
    f.status.statusCategory.key !== "done" ||
    !f.assignee?.accountId ||
    !f.reporter?.accountId ||
    f.assignee.accountId === f.reporter.accountId
  )
    throw Error(
      "Use a completed flowproof-demo issue with a separate assignee and reporter.",
    );
  const changes = await json(
    await jira.requestJira(
      route`/rest/api/3/issue/${issue.id}/changelog?maxResults=100`,
    ),
  );
  const approval = changes.values?.findLast((event: any) =>
    event.items.some(
      (item: any) => item.fieldId === "status" || item.field === "status",
    ),
  );
  if (
    !changes.isLast ||
    approval?.author?.accountId !== f.assignee.accountId ||
    !approval.items.some(
      (item: any) =>
        (item.fieldId === "status" || item.field === "status") &&
        item.to === f.status.id,
    )
  ) {
    throw Error(
      "Unverified approval. The assigned reviewer must complete this demo issue with a visible transition in a history of at most 100 changes.",
    );
  }
  if (f.labels.includes("flowproof-restricted"))
    throw Error("ContextVault blocked the restricted source.");
  const project = await json(
    await jira.requestJira(route`/rest/api/3/project/${f.project.id}`),
  );
  const type = project.issueTypes.find(
    (t: any) => !t.subtask && t.name === "Task",
  );
  if (!type) throw Error("A Task issue type is required.");
  try {
    await kvs.set(id, { state: "Pending" }, { keyPolicy: "FAIL_IF_EXISTS" });
  } catch (error) {
    const receipt = await kvs.get<Receipt>(id);
    if (!receipt) throw error;
    return log({
      state: "Suppressed · " + receipt.state,
      ...(receipt.key ? { key: receipt.key } : {}),
    });
  }
  let receipt: Receipt;
  try {
    const response = await jira.requestJira(route`/rest/api/3/issue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          project: { id: project.id },
          issuetype: { id: type.id },
          summary: "[FlowProof demo] Process " + issue.key,
          labels: ["flowproof-" + issue.id],
        },
      }),
    });
    receipt = response.ok
      ? { state: "Created", key: (await response.json()).key }
      : {
          state:
            response.status >= 500
              ? "Uncertain"
              : "Failed · " + response.status,
        };
  } catch {
    receipt = { state: "Uncertain" };
  }
  await kvs.set(id, receipt);
  return log(receipt);
}
resolver.define("history", ({ payload }) => protect(payload.key, true));
resolver.define("protect", ({ payload }) => protect(payload.key));
export const handler = resolver.getDefinitions();
export const processPayment = async ({ issueKey }: { issueKey: string }) =>
  protect(issueKey);
export function investigate(input: {
  burst?: number;
  limit?: number;
  seed?: number;
  count?: number;
  scenario?: number;
}) {
  const settings = {
    ...sample,
    burst: Math.max(1, Math.min(100, Math.floor(Number(input.burst) || 5))),
    limit: Math.max(
      1,
      Math.min(1000000, Math.floor(Number(input.limit) || 10000)),
    ),
    seed: Number(input.seed) || 17,
  };
  settings.count = Math.min(
    2000,
    Math.max(1, Math.floor(Number(input.count) || 1000)),
  );
  const cases = generate(settings);
  const selected = cases[Number(input.scenario) - 1];
  const before = run(settings, 0, cases);
  const options = Array.from({ length: 8 }, (_, i) => i).sort(
    (a, b) =>
      a.toString(2).replaceAll("0", "").length -
      b.toString(2).replaceAll("0", "").length,
  );
  const mask = options.find((m) => !run(settings, m).failed) ?? 7;
  return {
    source: "Fictional vendor simulation only",
    selected,
    selectedTrace: selected
      ? replay(selected, settings, 0).filter(
          (s, i) => i < 5 || s.title.includes("copied"),
        )
      : [],
    settings,
    failed: before.failed,
    findings: before.findings.map((f, i) => ({
      name: titles[i],
      count: f.count,
      trace: f.example ? replay(f.example, settings, 0).slice(0, f.length) : [],
    })),
    suggestions: guards.filter((_, i) => mask & (1 << i)),
    remaining: run(settings, mask).failed,
  };
}
