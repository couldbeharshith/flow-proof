import { readFileSync, statSync } from "node:fs";
import { importChecks, evaluateCase } from "../src/regression";
const [file, proposal] = process.argv.slice(2);
try {
  if (!file || !/^[0-7]$/.test(proposal) || statSync(file).size > 250000)
    throw Error();
  const mask = Number(proposal);
  const results = importChecks(readFileSync(file, "utf8")).map((check) => ({
    case: check.id,
    seed: check.settings.seed,
    expected: check.expected,
    ...evaluateCase(check, mask),
  }));
  const failed = results.filter((r) => !r.after).length;
  const unverified = results.filter((r) => r.unresolved.length).length;
  console.log(
    JSON.stringify(
      { scope: "Local model only", mask, failed, unverified, results },
      null,
      2,
    ),
  );
  process.exitCode = failed ? 1 : unverified ? 2 : 0;
} catch {
  console.error("Supply a valid FlowProof checks file and guard mask 0–7.");
  process.exitCode = 2;
}
