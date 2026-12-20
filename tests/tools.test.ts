import { test, expect } from "bun:test";
import { replayFailure } from "../src/tools";
test("Rovo and MCP compare numbered completion requirements without echoing text", () => {
  const evidence = JSON.stringify({
    format: "FlowProof/gates/1",
    path: [1, 2, 1, 3],
    completion: 3,
    gates: [1, 4],
    name: "private",
  });
  const result = replayFailure({ evidence });
  expect(result.completionEvent).toBe(4);
  expect(result.requirements.map((x) => x.outcome)).toEqual([
    "Stage visited",
    "Stage missing",
  ]);
  expect(JSON.stringify(result)).not.toContain("private");
  expect(() => replayFailure({ evidence: "{}" })).toThrow();
  expect(() => replayFailure({ evidence: " ".repeat(4097) })).toThrow();
});
