import { createHash } from "node:crypto";
import type { Workflow } from "./model";

export function digest(data: unknown) {
  return createHash("sha256")
    .update(
      JSON.stringify(data, (_, value) =>
        value && typeof value === "object" && !Array.isArray(value)
          ? Object.fromEntries(
              Object.keys(value)
                .sort()
                .map((key) => [key, value[key]]),
            )
          : value,
      ),
    )
    .digest("hex");
}

export function decodeWorkflow(data: any): Workflow {
  const w = data.workflows?.[0];
  if (!w || data.workflows.length !== 1) throw Error("Workflow unavailable");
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

  const id = w.id ?? w.entityId;
  if (typeof id === "string") {
    const statuses = result.nodes
      .map((n) => [n.statusId, n.name, n.done])
      .sort();
    result.origin = {
      id,
      revision: digest([
        w.version,
        w.name,
        statuses,
        w.transitions,
        w.statuses,
      ]),
    };
  }
  return result;
}
