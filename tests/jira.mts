import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const id = readFileSync("manifest.yml", "utf8").match(
  /ecosystem::app\/([a-f0-9-]+)/,
)?.[1];
const origin = "https://one-atlas-w4m7c.atlassian.net";
const environment = process.argv.includes("--production")
  ? "9f929433-3062-431c-a4e0-20a6c9983e15"
  : process.argv.includes("--staging")
    ? "233035d9-32c3-469c-bc58-d8fcae26a343"
    : "af024019-6a64-4063-8e97-e77f2f888512";
const browser = await chromium.launch({ channel: "chrome", headless: false });
async function checkJira() {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 980 },
  });
  await page.goto(origin + "/jira/apps/" + id + "/" + environment, {
    waitUntil: "commit",
  });
  console.log("Sign in to the FPAY site. Read-only checks.");
  const f = page
    .frameLocator('iframe[src*="cdn.prod.atlassian-dev.net"]')
    .first();
  const click = (name: string) =>
    f.getByRole("button", { name, exact: true }).click();
  await f.getByText("Test a workflow change").waitFor({ timeout: 300000 });
  await click("Review history");
  if (process.argv.includes("--limited")) {
    const result = await page.request.get(
      origin + "/rest/api/3/mypermissions",
      {
        params: {
          projectKey: "FPAY",
          permissions: "ADMINISTER,ADMINISTER_PROJECTS,BROWSE_PROJECTS",
        },
      },
    );
    const { permissions } = await result.json();
    assert(
      permissions.BROWSE_PROJECTS.havePermission &&
        !permissions.ADMINISTER.havePermission &&
        !permissions.ADMINISTER_PROJECTS.havePermission,
    );
  }
  await f.getByLabel("Project key").fill("FPAY");
  await click("Read completed work");
  await f.getByLabel("First requirement").selectOption({ label: "Backlog" });
  await f.getByLabel("Compare with").selectOption({ label: "In Progress" });
  const rows = f.locator(".observedRoute");
  const total = await rows.count();
  assert(total > 0 && total <= 10);
  const shared = f.locator(".edge").filter({ hasText: "Backlog → Done" });
  await click("Inspect this transition");
  const mapping = await shared.locator(".mapping").innerText();
  if (process.argv.includes("--limited")) {
    assert.match(mapping, /Unverified|Done · #41 · Any status/);
  } else {
    assert.match(mapping, /Done · #41 · Any status/);
    await click("Hide configuration");
  }
  await shared
    .getByRole("button", { name: "Replay FPAY-24", exact: true })
    .click();
  await f.getByText(/Requirements differ at completion event 2/).waitFor();
  await click("Close replay");
  await rows.filter({ hasText: "FPAY-26" }).getByText("Visited both").waitFor();
  await click("Replay this change for FPAY-24");
  await f.getByText(/Requirements differ at completion event 2/).waitFor();
  const download = page.waitForEvent("download");
  await click("Save anonymous regression");
  const path = await (await download).path();
  assert.doesNotMatch(readFileSync(path, "utf8"), /FPAY|Backlog|In Progress/);
  await click("Close replay");
  await f.getByLabel("Open anonymous regression").setInputFiles(path);
  await f
    .getByText(/Anonymous regression/)
    .first()
    .waitFor();
  await click("Close replay");
  await rows
    .filter({ hasText: "FPAY-24" })
    .getByText("Inspect", { exact: true })
    .click();
  await f.getByText("Independent completion verified").waitFor();
  await click("Find dependencies");
  await f.getByText("FPAY-23 · Backlog").waitFor();
  await click("Trace disclosure");
  await f.getByText(/FPAY-23 .*Payment instructions/).waitFor();
  if (process.argv.includes("--limited")) {
    await f.getByText("Project policy · administrators").click();
    assert(
      await f.getByRole("button", { name: "Save project policy" }).isDisabled(),
    );
    return;
  }
  await click("Check history and reconcile");
  await f
    .getByRole("status")
    .filter({ hasText: /attempts/ })
    .first()
    .waitFor();
  await click("Workflow paths");
  await click("Browse Jira workflows");
  await f
    .locator("select")
    .and(f.getByLabel("Workflow name"))
    .selectOption({ label: "Software Simplified Workflow for Project FPAY" });
  await click("Import workflow");
  await f
    .getByLabel("Required approval status")
    .selectOption({ label: "In Progress" });
  await f.getByText("Potential bypass", { exact: true }).first().waitFor();
  console.log(
    "History, gate replay, file, completion evidence, Graph, disclosure and workflow checks passed.",
  );
}
try {
  await checkJira();
} finally {
  await browser.close();
}
