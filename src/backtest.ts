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
export function completionEdges(sample: Sample, first: string, second: string) {
  const rows = backtest(sample, second);
  const done = new Set(sample.stages.filter((s) => s.done).map((s) => s.id));
  const groups = new Map<
    string,
    {
      ids: string[];
      total: number;
      missing: number;
      index: number;
      control?: number;
    }
  >();
  compareStages(sample, first, second).forEach((change, i) => {
    if (change === "Unavailable" || change === "Unverified") return;
    const row = rows[i],
      path = row.path.slice(row.start);
    const end = path.findIndex((id) => done.has(id));
    if (end < 1) return;
    const ids = path.slice(end - 1, end + 1);
    const key = JSON.stringify(ids);
    if (!groups.has(key))
      groups.set(key, { ids, total: 0, missing: 0, index: i });
    const entry = groups.get(key)!;
    entry.total++;
    if (row.outcome === "Stage missing") {
      if (
        !entry.missing ||
        end <
          rows[entry.index].path
            .slice(rows[entry.index].start)
            .findIndex((id) => done.has(id))
      )
        entry.index = i;
      entry.missing++;
    } else entry.control ??= i;
  });
  return [...groups.values()]
    .filter((e) => e.missing)
    .sort((a, b) => b.missing - a.missing);
}
