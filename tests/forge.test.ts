import { test, expect, mock, beforeEach } from "bun:test";
const data = new Map<string, any>();
const handlers = new Map<string, Function>();
const store = {
  async delete(key: string) {
    data.delete(key);
  },
  async set(key: string, value: unknown, options?: { keyPolicy: string }) {
    if (options?.keyPolicy === "FAIL_IF_EXISTS" && data.has(key))
      throw Error("Conflict");
    data.set(key, value);
  },
  async get(key: string) {
    return data.get(key);
  },
  query() {
    return {
      where() {
        return this;
      },
      limit() {
        return this;
      },
      cursor() {
        return this;
      },
      async getMany() {
        return { results: [] };
      },
    };
  },
};
mock.module("@forge/kvs", () => ({
  kvs: store,
  WhereConditions: { beginsWith: (s: string) => s },
}));
mock.module("@forge/resolver", () => ({
  default: class {
    define(name: string, fn: Function) {
      handlers.set(name, fn);
    }
    getDefinitions() {
      return handlers;
    }
  },
}));
const call = (name: string, payload: object = { key: "FPAY-21" }) =>
  handlers.get(name)!({ payload, context: { accountId: "reviewer" } });
let admin = false,
  allowed = true,
  rejectCode = 0,
  coedit = false,
  status = 200,
  created = 0,
  uncertain = false,
  changed = false,
  matchCount = 1;
const source = {
  id: "21",
  key: "FPAY-21",
  fields: {
    summary: "Vendor payment",
    project: { id: "456" },
    labels: ["flowproof-ready"],
    assignee: { accountId: "reviewer" },
    reporter: { accountId: "requester" },
    status: { statusCategory: { key: "done" }, id: "10" },
  },
};
async function requestJira(path: string, options?: { body: string }) {
  if (status !== 200) return new Response("", { status });
  if (path.includes("/mypermissions"))
    return Response.json({
      permissions: {
        CREATE_ISSUES: { havePermission: allowed },
        ADMINISTER: { havePermission: admin },
      },
    });
  if (path.endsWith("/workflows"))
    return Response.json({
      statuses: [{ statusReference: "1", name: "Open" }],
      workflows: [
        {
          id: "workflow-1",
          name: "Release",
          statuses: [{ statusReference: "1" }],
          transitions: [
            { id: "10", type: "INITIAL", toStatusReference: "1", links: [] },
          ],
        },
      ],
    });
  if (path.includes("/changelog"))
    return Response.json({
      isLast: true,
      values: [
        {
          author: { accountId: "reviewer" },
          items: [
            { fieldId: "status", to: "10" },
            ...(coedit ? [{ fieldId: "reporter" }] : []),
          ],
        },
        ...(changed ? [{ items: [{ fieldId: "reporter" }] }] : []),
      ],
    });
  if (path.includes("/project/"))
    return Response.json({ issueTypes: [{ name: "Task", id: "1" }] });
  if (path.includes("/search/jql"))
    return Response.json({
      issues: Array.from({ length: matchCount }, () => ({
        key: "FPAY-22",
        fields: { summary: "Follow up on FPAY-21" },
      })),
    });
  if (path.endsWith("/issue")) {
    created++;
    if (rejectCode) return new Response("", { status: rejectCode });
    expect(JSON.parse(options!.body).fields.description).toBeUndefined();
    if (uncertain) throw Error("Lost response");
    return Response.json({ key: "FPAY-22" });
  }
  return Response.json(source);
}
mock.module("@forge/api", () => ({
  default: { asUser: () => ({ requestJira }), asApp: () => ({ requestJira }) },
  route: String.raw,
}));
const { processPayment } = await import("../src/index");
beforeEach(() => {
  data.clear();
  admin = false;
  allowed = true;
  rejectCode = 0;
  coedit = false;
  created = 0;
  uncertain = false;
  changed = false;
  status = 200;
  matchCount = 1;
});
test("history rechecks admin access and rejects competing baseline commits", async () => {
  const request = { id: "workflow-1" };
  admin = true;
  const { revision } = await call("versions", request);
  const capture = () =>
    call("versions", {
      ...request,
      revision,
      op: "capture",
      tip: 0,
      message: "Review",
    });
  const results = await Promise.allSettled([capture(), capture()]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  await expect(capture()).rejects.toThrow("Refresh");
  data.delete("vc2:workflow-1:latest");
  expect((await call("versions", request)).heads.main).toBe(1);
  admin = false;
  for (const op of ["read", "branch", "copy", "merge"])
    await expect(call("versions", { ...request, op })).rejects.toThrow(
      "administration",
    );
  expect(data.size).toBe(1);
});
test("transition edits and missing permissions never reserve a write", async () => {
  coedit = true;
  expect((await call("protect")).state).toContain("changed");
  coedit = false;
  allowed = false;
  expect((await call("protect")).state).toContain("permission");
  expect(created).toBe(0);
  allowed = true;
  for (rejectCode of [400, 403, 429])
    expect((await call("protect")).state).toContain("Failed");
  rejectCode = 0;
  expect((await call("protect")).state).toBe("Created");
});
test("permission denial and admin checks fail closed", async () => {
  status = 403;
  await expect(call("protect")).rejects.toThrow("403");
  status = 200;

  await expect(
    call("audit", { key: "FPAY-21", terms: "private" }),
  ).rejects.toThrow("administrator");
  expect(created).toBe(0);
});
test("100 resolver calls share one operation lock", async () => {
  const receipts = await Promise.all(
    Array.from({ length: 100 }, () => call("protect")),
  );
  expect(created).toBe(1);
  expect(receipts.filter((r) => r.state.startsWith("Suppressed"))).toHaveLength(
    99,
  );
});
test("ambiguous or missing reconciliation never unlocks an uncertain delivery", async () => {
  uncertain = true;
  expect((await call("protect")).state).toBe("Uncertain");
  for (matchCount of [0, 2]) {
    expect((await call("history"))[0].state).toContain("Unresolved");
    expect((await call("protect")).state).toContain("Suppressed");
  }
  matchCount = 1;
  expect((await call("history"))[0].key).toBe("FPAY-22");
  expect((await call("protect")).state).toContain("Uncertain");
  expect(created).toBe(1);
});

test("edits after approval and project restrictions stop writes", async () => {
  changed = true;
  expect((await call("protect")).state).toContain("changed");
  changed = false;
  data.set("policy:456", "vendor");
  await expect(processPayment({ issueKey: "FPAY-21" })).rejects.toThrow(
    "did not confirm",
  );
  expect(created).toBe(0);
});

import { testDefaults, run, replay, generate } from "../src/model";
import { explainFork } from "../src/decision";
import { defaults } from "../src/profiles";
import { exportChecks, examples } from "../src/regression";
test("Rovo separates a late fork from event-one corrections", async () => {
  const { investigate } = await import("../src/index");
  const settings = {
    ...testDefaults,
    ...defaults("deploy"),
    seed: 207163,
    plan: {
      name: "Private workflow",
      paths: [
        { reviewed: false, names: ["Confidential", "Done"] },
        { reviewed: true, names: ["Open", "Review", "Done"] },
      ],
      controls: 2 as const,
      unknown: [],
      create: true,
      copy: true,
    },
  };
  const check = async (fork: number, scenario = 3, baseline = 0) =>
    investigate({
      runId: await call("shareRun", {
        settings,
        scenario,
        baseline,
        mask: 7,
        fork,
      }),
    });
  const late = await check(3);
  expect(late.selectedTrace).toEqual(late.selectedProposal);
  expect(late.selectedFirstDifference).toBeNull();
  expect(late.selectedProposalStillFails).toBe(true);
  expect(late.selectedVerdict).toContain(
    "event 4 is too late to change event 3",
  );
  expect(late.selectedVerdict).toContain("No event changed");
  expect(late.suiteVerdict).toContain("Proposed failures: 0");
  expect(late.correctedTrace).toEqual([]);
  expect(late.findings.every((f) => !f.trace.length)).toBe(true);
  expect(JSON.stringify(late)).not.toContain("Confidential");
  const timely = await check(2);
  expect(timely.selectedFirstDifference).toBe(3);
  expect(timely.selectedProposalStillFails).toBe(false);
  expect(timely.selectedVerdict).toContain("Held for review");
  const safe = await check(3, 2, 1);
  expect(safe.selectedFirstDifference).toBeNull();
  expect(safe.selectedProposalStillFails).toBe(false);
  expect(safe.selectedVerdict).not.toContain("too late");
  const burst = { ...generate(settings)[2], deliveries: 5 };
  const mixed = explainFork(
    replay(burst, settings, 4),
    replay(burst, settings, 7, 3, 4),
    3,
  );
  expect(mixed.stillFails).toBe(true);
  expect(mixed.difference).toBe(7);
  expect(mixed.summary).toContain("too late to change event 3");
  expect(mixed.summary).toContain("Duplicate suppressed");
});
test("shared agent actions use imported cases and saved checks omit Jira text", async () => {
  const { comparePolicies, suggestFix, investigate } =
    await import("../src/index");
  const settings = {
    ...testDefaults,
    note: "Vendor bank details",
    plan: {
      name: "private workflow",
      paths: [
        { reviewed: false, names: ["Private", "Complete"] },
        { reviewed: true, names: ["Review", "Complete"] },
      ],
      unknown: [],
      create: true,
      copy: true,
    },
  };
  const runId = await call("shareRun", {
    settings,
    scenario: 1,
    baseline: 0,
    mask: 7,
  });
  const comparison = (await comparePolicies({ runId })) as any;
  expect(comparison.before).toBe(run(settings, 0).failed);
  expect(comparison.after).toBe(0);
  expect((await investigate({ runId })).failed).toBe(comparison.before);
  expect(((await suggestFix({ runId })) as any).guards.length).toBe(3);
  const checks = exportChecks(examples(settings));
  await call("checks", { data: checks });
  expect(await call("checks", {})).toEqual(checks);
  expect(JSON.stringify([...data.values()])).not.toMatch(
    /vendor bank details|private workflow/i,
  );
});
