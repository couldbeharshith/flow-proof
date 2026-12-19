import { sample, generate, run, minimumGuards } from "../src/model";
for (const count of [1000, 2000]) {
  const settings = { ...sample, count },
    times = [];
  for (let i = 0; i < 13; i++) {
    const start = performance.now(),
      cases = generate(settings);
    const before = run(settings, 0, cases),
      mask = minimumGuards(settings, cases),
      after = run(settings, mask, cases);
    if (after.failed || !before.failed) throw Error("Bad benchmark result");
    if (i >= 2) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  console.log(
    count,
    "cases, median ms",
    times[5].toFixed(1),
    "max",
    times[10].toFixed(1),
  );
}
