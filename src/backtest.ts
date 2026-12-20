export type Stage = { id: string; name: string; done: boolean };
export type Journey = {
  key: string;
  path: string[];
  available?: string[];
  gap?: string;
};
export type Sample = { stages: Stage[]; rows: Journey[] };
type Change = { fieldId?: string; field?: string; from?: string; to?: string };
type Page = {
  isLast?: boolean;
  startAt?: number;
  total?: number;
  values?: { items?: Change[] }[];
};

export function journey(
  key: string,
  current: string,
  page: Page,
  stages: Stage[],
): Journey {
  const gap = (reason: string) => ({ key, path: [], gap: reason });
  if (
    !page.isLast ||
    page.startAt !== 0 ||
    !page.values ||
    page.total !== page.values.length
  )
    return gap("Incomplete history");
  const path: string[] = [];
  for (const event of page.values) {
    if (!Array.isArray(event.items)) return gap("Missing change details");
    const moves = event.items.filter(
      (i) => (i.fieldId ?? i.field) === "status",
    );
    if (!moves.length) continue;
    const { from, to } = moves[0];
    if (
      moves.length !== 1 ||
      !from ||
      !to ||
      (path.length && path.at(-1) !== from)
    )
      return gap("Discontinuous status history");
    if (!path.length) path.push(from);
    path.push(to);
  }
  if (!path.length || path.at(-1) !== current)
    return gap("Completion not confirmed");
  const known = new Map(stages.map((s) => [s.id, s]));
  if (path.some((id) => !known.has(id)) || !known.get(current)?.done)
    return gap("Status mapping changed");
  return { key, path };
}
export function backtest({ stages, rows }: Sample, required: string) {
  const done = new Set(stages.filter((s) => s.done).map((s) => s.id));
  if (!stages.some((s) => !s.done && s.id === required))
    throw Error("Select a review stage.");
  return rows.map((row) => {
    const prior = row.path.findLastIndex((id) => !done.has(id));
    const start =
      row.path.slice(0, prior).findLastIndex((id) => done.has(id)) + 1;
    const met = row.path.slice(start, prior + 1).includes(required);
    return {
      ...row,
      start,
      outcome:
        row.gap || prior < 0
          ? "Unverified"
          : row.available && !row.available.includes(required)
            ? "Unavailable"
            : met
              ? "Stage visited"
              : "Stage missing",
    };
  });
}

export function compareStages(sample: Sample, first: string, second: string) {
  const before = backtest(sample, first),
    after = backtest(sample, second);
  return before.map(({ outcome: a }, i) => {
    const b = after[i].outcome;
    if (a === "Unverified" || b === "Unverified") return "Unverified";
    if (a === "Unavailable" || b === "Unavailable") return "Unavailable";
    if (a === b) return a === "Stage missing" ? "Missing both" : "Visited both";
    return b === "Stage missing" ? "Missing second" : "Missing first";
  });
}
