import { recheck, type Watch } from "../src/watch";
import { decodeWorkflow } from "../src/workflow";
import { readFileSync, statSync } from "node:fs";
function read(path: string, max: number) {
  if (!path || statSync(path).size > max) throw Error();
  return JSON.parse(readFileSync(path, "utf8"));
}
async function current(id: string) {
  const { JIRA_SITE: site, JIRA_EMAIL: email, JIRA_TOKEN: token } = process.env;
  if (
    !site ||
    !email ||
    !token ||
    !/^https:\/\/[a-z0-9-]+\.atlassian\.net$/.test(site) ||
    !/^[-a-zA-Z0-9]{1,100}$/.test(id)
  )
    throw Error();
  const response = await fetch(site + "/rest/api/3/workflows", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    headers: {
      "Content-Type": "application/json",
      Authorization:
        "Basic " + Buffer.from(email + ":" + token).toString("base64"),
    },
    body: JSON.stringify({ workflowIds: [id] }),
  });
  if (!response.ok) throw Error();
  return response.json();
}
try {
  const [, , file, offline] = process.argv;
  const contract: Watch = read(file, 350000);
  const data = offline
    ? read(offline, 5000000)
    : await current(contract.source.id);
  const r = recheck(contract, decodeWorkflow(data));
  console.log(
    JSON.stringify(
      {
        source: offline ? "Supplied Jira response" : "Current Jira workflow",
        changed: r.changed,
        newBypasses: r.bypass,
        addedTransitionLinks: r.addedEdges,
        lostReviewedRoutes: r.lost,
        scenarios: r.settings.count,
        modeledFailures: r.failed,
        priorFailures: r.previous,
        decision: r.blocked ? "Blocked" : "Unverified",
        requiresReview: ["Jira permissions", "Automation and transition rules"],
      },
      null,
      2,
    ),
  );
  process.exitCode = r.blocked ? 1 : 2;
} catch {
  console.error(
    "Cannot verify workflow. Check the watch file, required stage and Jira access or the supplied bulk workflow response.",
  );
  process.exitCode = 2;
}
