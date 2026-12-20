import api, { route } from "@forge/api";
import { kvs, WhereConditions } from "@forge/kvs";
import { randomUUID } from "node:crypto";
import { assess } from "./evidence";
import { journey, type Stage } from "./backtest";
import type { Workflow } from "./model";
import Resolver from "@forge/resolver";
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
resolver.define("projects", async ({ payload }) => {
  const query = String(payload.query ?? "")
    .trim()
    .slice(0, 80);
  const response = await json(
    await api
      .asUser()
      .requestJira(
        route`/rest/api/3/project/search?maxResults=25&orderBy=name&query=${query}`,
      ),
  );
  return response.values.map(
    ({ key, name }: { key: string; name: string }) => ({ key, name }),
  );
});
resolver.define("backtest", async ({ payload }) => {
  const project = String(payload.project ?? "")
    .trim()
    .toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(project))
    throw Error("Enter a project key.");
  const jira = api.asUser();
  const types = await json(
    await jira.requestJira(route`/rest/api/3/project/${project}/statuses`),
  );
  const catalog = new Map<string, Stage>();
  for (const type of types)
    for (const s of type.statuses) {
      if (s.statusCategory?.key && s.id && s.name)
        catalog.set(s.id, {
          id: s.id,
          name: s.name,
          done: s.statusCategory.key === "done",
        });
    }
  const stages = [...catalog.values()];
  const result = await json(
    await jira.requestJira(route`/rest/api/3/search/jql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jql:
          'project = "' +
          project +
          '" AND statusCategory = Done ORDER BY updated DESC, key DESC',
        fields: ["status", "issuetype"],
        maxResults: 10,
      }),
    }),
  );
  const issues: {
    id: string;
    key: string;
    fields: { status: { id: string }; issuetype?: { id: string } };
  }[] = result.issues;
  const rows = [];
  for (let i = 0; i < issues.length; i += 4) {
    rows.push(
      ...(await Promise.all(
        issues.slice(i, i + 4).map(async (issue) => {
          try {
            const page = await json(
              await jira.requestJira(
                route`/rest/api/3/issue/${issue.id}/changelog?maxResults=100`,
              ),
            );
            const type = types.find(
              (t: { id: string }) => t.id === issue.fields.issuetype?.id,
            );
            if (!type)
              return { key: issue.key, path: [], gap: "Unknown issue type" };
            const available: string[] = type.statuses.map((s: Stage) => s.id);
            const history = journey(
              issue.key,
              issue.fields.status.id,
              page,
              stages.filter((s) => available.includes(s.id)),
            );
            return { ...history, available };
          } catch {
            return { key: issue.key, path: [], gap: "History unavailable" };
          }
        }),
      )),
    );
  }
  return { stages, rows };
});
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
resolver.define("workflow", async ({ payload }) => readWorkflow(payload.name));
async function readWorkflow(name: string) {
  const data = await json(
    await api.asUser().requestJira(route`/rest/api/3/workflows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowNames: [name] }),
    }),
  );
  const w = data.workflows?.[0];
  if (!w || data.workflows.length !== 1 || w.name !== name)
    throw Error("Workflow unavailable");
  const result: Workflow = {
    name: w.name,
    nodes: w.statuses.map((item: any) => {
      const status = data.statuses.find(
        (s: any) => s.statusReference === item.statusReference,
      );
      return {
        id: item.statusReference,
        statusId: status?.id?.toString(),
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
        transitionId: t.id,
        checks: [
          ...(t.validators ?? []).map(
            (v: any) => "Validator · " + (v.ruleKey ?? "custom"),
          ),
          ...(t.conditions?.conditions ?? []).map(
            (v: any) => "Condition · " + (v.ruleKey ?? "group"),
          ),
          ...(t.conditions?.conditionGroups ?? []).map(
            (v: any) => "Group · " + (v.operation ?? "nested"),
          ),
        ],
      })),
    ),
  };
  return result;
}
resolver.define("transition", async ({ payload }) => {
  const { key } = payload;
  if (typeof key !== "string" || !/^([A-Z][A-Z0-9_]+)-\d+$/.test(key))
    throw Error("Invalid key");
  const jira = api.asUser();
  const issue = await json(
    await jira.requestJira(
      route`/rest/api/3/issue/${key}?fields=project,issuetype`,
    ),
  );
  if (issue.key !== key || !issue.fields.issuetype?.id)
    throw Error("Issue changed");
  const { project, issuetype } = issue.fields;
  const data = await json(
    await jira.requestJira(
      route`/rest/api/3/workflowscheme/project?projectId=${project.id}`,
    ),
  );
  const matches = data.values.filter((v: any) =>
    v.projectIds?.some((id: any) => String(id) === project.id),
  );
  const scheme = matches.length === 1 ? matches[0].workflowScheme : null;
  if (!scheme?.issueTypeMappings) throw Error("Unknown mapping");
  const name = scheme.issueTypeMappings[issuetype.id] ?? scheme.defaultWorkflow;
  if (!name) throw Error("No configured workflow");
  return { type: issuetype.name, workflow: await readWorkflow(name) };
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
        fields: ["assignee", "status", "project", "issuelinks"],
      }),
    }),
  );
  const direct = related.issues.map((i: any) => {
    const edge = issue.fields.issuelinks?.find(
      (l: any) =>
        l.type.name === "Blocks" &&
        [l.inwardIssue?.key, l.outwardIssue?.key].includes(i.key),
    );
    const relation =
      issue.fields.parent?.key === i.key
        ? "Parent"
        : edge?.inwardIssue
          ? "Blocked by"
          : edge?.outwardIssue
            ? "Blocks"
            : "Related";
    return {
      key: i.key,
      relation,
      owner: i.fields.assignee?.displayName ?? "Unassigned",
      status: i.fields.status.name,
      complete: i.fields.status.statusCategory?.key === "done",
      project: i.fields.project?.key,
    };
  });
  const known = new Set([issue.key, ...direct.map((d: any) => d.key)]);
  const downstream = new Map<string, string>();
  for (const item of related.issues) {
    if (!direct.some((d: any) => d.key === item.key && d.relation === "Blocks"))
      continue;
    for (const link of item.fields.issuelinks ?? []) {
      const child = link.outwardIssue;
      if (
        link.type.name !== "Blocks" ||
        !child ||
        known.has(child.key) ||
        !/^\d+$/.test(child.id) ||
        downstream.size >= 15
      )
        continue;
      downstream.set(child.id, item.key);
    }
  }
  if (!downstream.size) return direct;
  const more = await json(
    await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jql: "id in (" + [...downstream.keys()].join(",") + ")",
        fields: ["assignee", "status", "project"],
      }),
    }),
  );
  return [
    ...direct,
    ...more.issues.map((i: any) => ({
      key: i.key,
      relation: "Blocks",
      via: downstream.get(i.id),
      owner: i.fields.assignee?.displayName ?? "Unassigned",
      status: i.fields.status.name,
      complete: i.fields.status.statusCategory?.key === "done",
      project: i.fields.project?.key,
    })),
  ];
});
type Receipt = { state: string; key?: string };
resolver.define("audit", async ({ payload }) => {
  const key = String(payload.key);
  if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(key)) throw Error("Invalid issue key");
  const jira = api.asUser();
  const issue = await json(
    await jira.requestJira(
      route`/rest/api/3/issue/${key}?fields=summary,description,labels,project,issuelinks`,
    ),
  );
  const id = issue.fields.project.id;
  const { permissions } = await json(
    await jira.requestJira(
      route`/rest/api/3/mypermissions?projectId=${id}&permissions=ADMINISTER_PROJECTS,ADMINISTER`,
    ),
  );
  const admin = !!(
    permissions.ADMINISTER_PROJECTS?.havePermission ||
    permissions.ADMINISTER?.havePermission
  );
  const registry = "policy:" + id;
  if (payload.terms !== undefined) {
    if (
      !admin ||
      typeof payload.terms !== "string" ||
      payload.terms.length > 500
    )
      throw Error(
        "A project administrator must approve a policy of at most 500 characters.",
      );
    await kvs.set(registry, payload.terms.trim());
  }
  const policy = (await kvs.get<string>(registry)) ?? "";
  const source = assess(issue.fields, policy);
  const paths = [
    issue.key +
      " · " +
      source.reason +
      " · " +
      (source.restricted
        ? "Protected task blocked"
        : "Only a fixed task summary may leave the source"),
  ];
  if (admin)
    paths.push(
      "Policy administrator · " +
        issue.fields.project.key +
        (payload.terms !== undefined ? " · saved" : ""),
    );
  const keys: string[] = (issue.fields.issuelinks ?? [])
    .map((l: any) => (l.inwardIssue ?? l.outwardIssue)?.key)
    .filter(Boolean);
  if (!keys.length) paths.push("No visible direct links.");
  if (keys.length > 10) paths.push("Additional links unverified.");
  const seen = new Set([issue.key, ...keys]);
  const direct = keys.slice(0, 10).map((link) => ({ link, path: issue.key }));
  async function trace(batch: typeof direct) {
    return Promise.all(
      batch.map(async ({ link, path }) => {
        try {
          const target = await json(
            await jira.requestJira(
              route`/rest/api/3/issue/${link}?fields=summary,description,labels,project,issuelinks`,
            ),
          );
          const other = assess(target.fields, policy);
          const chain = path + " → " + link;
          const next: string[] = (target.fields.issuelinks ?? [])
            .map((l: any) => (l.outwardIssue ?? l.inwardIssue)?.key)
            .filter(Boolean);
          return {
            chain,
            next,
            label:
              chain +
              " · " +
              (id === target.fields.project.id
                ? "Same project"
                : "Cross-project audience unverified") +
              " · " +
              other.reason,
          };
        } catch {
          return {
            chain: path,
            next: [],
            label: "Linked item unavailable · unverified",
          };
        }
      }),
    );
  }
  const first = await trace(direct);
  const next: typeof direct = [];
  for (const item of first)
    for (const link of item.next) {
      if (seen.has(link)) continue;
      seen.add(link);
      next.push({ link, path: item.chain });
    }
  const second = await trace(next.slice(0, 10 - direct.length));
  const links = [...first, ...second].map((item) => item.label);
  if (next.length + direct.length > 10)
    links.push("Additional paths unverified");
  return { paths: [...paths, ...links], ...(admin ? { policy } : {}) };
});
resolver.define("review", async ({ payload }) =>
  protect(payload.key, false, true),
);
async function protect(key: string, history = false, review = false) {
  if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(key)) throw Error("Invalid issue key");
  const jira = api.asUser();
  const issue = await json(
    await jira.requestJira(
      route`/rest/api/3/issue/${key}?fields=project,labels,status,reporter,assignee,summary,description`,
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
    if (
      current &&
      ["Pending", "Uncertain", "Confirmation deferred"].includes(current.state)
    ) {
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
        found[0].fields.summary === "Follow up on " + issue.key
      ) {
        attempts.unshift({
          state: "Unverified match · check provenance in Jira. Lock retained",
          key: found[0].key,
        });
      } else
        attempts.unshift({
          state: "Unresolved · verify in Jira before retrying",
        });
    } else if (current)
      attempts.unshift({ ...current, state: "Operation · " + current.state });
    return attempts;
  }
  async function log(receipt: Receipt) {
    if (review)
      return {
        state: receipt.state,
        summary: f.summary,
        status: f.status.name,
      };
    const now = Date.now();
    await kvs.set(
      prefix + (9999999999999 - now) + ":" + randomUUID(),
      { ...receipt, at: now },
      { ttl: { unit: "DAYS", value: 30 } },
    );
    return receipt;
  }
  if (
    !f.labels.includes("flowproof-ready") ||
    f.status.statusCategory.key !== "done" ||
    !f.assignee?.accountId ||
    !f.reporter?.accountId ||
    f.assignee.accountId === f.reporter.accountId
  )
    return log({
      state:
        "Blocked · Requires flowproof-ready, Done and a reviewer other than the reporter",
    });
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
    return log({
      state: "Unverified · No independent completion in the first 100 changes",
    });
  }
  if (
    changes.values
      .slice(changes.values.indexOf(approval))
      .some((event: any) =>
        event.items.some((item: any) =>
          ["reporter", "assignee", "description", "summary", "labels"].includes(
            item.fieldId ?? item.field,
          ),
        ),
      )
  ) {
    return log({
      state:
        "Blocked · Request changed during or after completion. Reopen for a new review.",
    });
  }
  const assessment = assess(
    f,
    (await kvs.get<string>("policy:" + f.project.id)) ?? "",
  );
  if (assessment.restricted)
    return log({ state: "Blocked · ContextVault · " + assessment.reason });
  if (review) return log({ state: "Independent completion verified" });
  const project = await json(
    await jira.requestJira(route`/rest/api/3/project/${f.project.id}`),
  );
  const type = project.issueTypes.find(
    (t: any) => !t.subtask && t.name === "Task",
  );
  if (!type) throw Error("A Task issue type is required.");
  const access = await json(
    await jira.requestJira(
      route`/rest/api/3/mypermissions?projectId=${f.project.id}&permissions=CREATE_ISSUES`,
    ),
  );
  if (!access.permissions?.CREATE_ISSUES?.havePermission)
    return log({ state: "Blocked · Create issues permission required" });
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
          summary: "Follow up on " + issue.key,
          labels: ["flowproof-" + issue.id],
        },
      }),
    });
    receipt = response.ok
      ? { state: "Created", key: (await response.json()).key }
      : {
          state: [400, 403, 429].includes(response.status)
            ? "Failed · " + response.status
            : "Uncertain",
        };
  } catch {
    receipt = { state: "Uncertain" };
  }
  if (receipt.state.startsWith("Failed · ")) await kvs.delete(id);
  else await kvs.set(id, receipt);
  return log(receipt);
}
resolver.define("history", ({ payload }) => protect(payload.key, true));
resolver.define("protect", ({ payload }) => protect(payload.key));
export const handler = resolver.getDefinitions();
export const processPayment = async ({ issueKey }: { issueKey: string }) => {
  const receipt = await protect(issueKey);
  if (
    Array.isArray(receipt) ||
    !["Created", "Suppressed · Created", "Suppressed · Reconciled"].includes(
      receipt.state,
    )
  )
    throw Error(
      "FlowProof did not confirm processing. Check the operation history.",
    );
  return receipt;
};
