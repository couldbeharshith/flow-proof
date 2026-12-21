import { readFileSync, statSync } from "node:fs";
import { comparePaths } from "../src/comparePaths";

function read(path: string) {
  if (!path || statSync(path).size > 1000000) throw Error();
  return readFileSync(path, "utf8");
}
try {
  console.log(
    JSON.stringify(
      comparePaths(read(process.argv[2]), read(process.argv[3])),
      null,
      2,
    ),
  );
} catch {
  console.error("Supply two FlowProof workflow evidence exports under 1 MB.");
  process.exitCode = 2;
}
