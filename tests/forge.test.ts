import { test, expect, mock, beforeEach } from "bun:test";
const data = new Map<string, any>();
const handlers = new Map<string, Function>();
const store = {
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
let status = 200,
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
    labels: ["flowproof-demo"],
    assignee: { accountId: "reviewer" },
    reporter: { accountId: "requester" },
    status: { statusCategory: { key: "done" }, id: "10" },
  },
};
async function requestJira(path: string, options?: { body: string }) {
  if (status !== 200) return new Response("", { status });
  if (path.includes("/mypermissions"))
    return Response.json({ permissions: {} });
  if (path.includes("/changelog"))
    return Response.json({
      isLast: true,
      values: [
        {
          author: { accountId: "reviewer" },
          items: [{ fieldId: "status", to: "10" }],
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
        fields: { summary: "[FlowProof demo] Process FPAY-21" },
      })),
    });
  if (path.endsWith("/issue")) {
    created++;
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
const { processPayment, investigate } = await import("../src/index");
beforeEach(() => {
  data.clear();
  created = 0;
  uncertain = false;
  changed = false;
  status = 200;
  matchCount = 1;
});
test("permission denial and admin checks fail closed", async () => {
  status = 403;
  await expect(call("protect")).rejects.toThrow("403");
  status = 200;
  await expect(call("sampleRequest", { project: "FPAY" })).rejects.toThrow(
    "permission",
  );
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
  expect((await call("protect")).state).toContain("Reconciled");
  expect(created).toBe(1);
});
test("deferred confirmation and real confirmation use the same lock", async () => {
  expect((await call("protect", { key: "FPAY-21", defer: true })).state).toBe(
    "Confirmation deferred",
  );
  expect((await call("history"))[0].state).toBe("Reconciled");
  await processPayment({ issueKey: "FPAY-21" });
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
test("Rovo tool respects a redacted snapshot and rejects expired IDs", async () => {
  const { sample } = await import("../src/model");
  const runId = await call("shareRun", {
    settings: { ...sample, count: 137, burst: 3, seed: 41 },
    mask: 5,
    scenario: 2,
  });
  const result = await investigate({ runId });
  expect([result.failed, result.proposedFailures, result.remaining]).toEqual([
    131, 59, 0,
  ]);
  data.clear();
  await expect(investigate({ runId })).rejects.toThrow("expired");
});
test("pinned release evidence agrees across Rovo, MCP and exports", async () => {
  const { sample } = await import("../src/model");
  const { report } = await import("../src/decision");
  const { comparePolicies } = await import("../src/tools");
  const point = { baseline: 3, mask: 1, scenario: 6, event: 4, fork: 0 };
  const runId = await call("shareRun", { settings: sample, ...point });
  const result = await investigate({ runId });
  const stats = report(sample, point).impact;
  expect(stats).toEqual({
    newCases: 413,
    remaining: 31,
    fixed: 0,
    tasks: [484, 1786],
    exposures: [243, 243],
    validControls: 24,
    validControlsHeld: 0,
  });
  expect(result.impact).toEqual(stats);
  expect(comparePolicies({ baseline: 3, proposal: 1 }).impact).toEqual(stats);
});
test("Rovo distinguishes the activation point from the changed side effect", async () => {
  const { sample } = await import("../src/model");
  const runId = await call("shareRun", {
    settings: sample,
    mask: 7,
    scenario: 6,
    fork: 1,
  });
  const result = await investigate({ runId });
  expect(result.selectedForkEvent).toBe(2);
  expect(result.selectedFirstDifference).toBe(5);
  expect(result.selectedChange).toEqual({
    event: 5,
    before: "Ticket created",
    after: "Duplicate suppressed",
  });
});
test("late forks cannot erase earlier duplicate side effects", async () => {
  const { sample } = await import("../src/model");
  const runId = await call("shareRun", {
    settings: sample,
    mask: 7,
    scenario: 6,
    fork: 5,
  });
  const r = await investigate({ runId });
  expect(r.proposedFailures).toBe(0);
  expect(r.selectedForkEvent).toBe(6);
  expect(r.selectedFirstDifference).toBeNull();
  expect(r.selectedChange).toBeNull();
  expect(r.selectedProposalStillFails).toBe(true);
});
