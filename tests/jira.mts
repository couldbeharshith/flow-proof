import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const id = readFileSync("manifest.yml", "utf8").match(
  /ecosystem::app\/([a-f0-9-]+)/,
)?.[1];
const origin = "https://one-atlas-w4m7c.atlassian.net";
const limited = process.argv.includes("--limited");
assert(
  !(limited && process.argv.includes("--create-demo")),
  "Limited checks are read only",
);
assert(
  !(
    process.argv.includes("--production") && process.argv.includes("--staging")
  ),
);
const environment = process.argv.includes("--production")
  ? "9f929433-3062-431c-a4e0-20a6c9983e15"
  : process.argv.includes("--staging")
    ? "233035d9-32c3-469c-bc58-d8fcae26a343"
    : "af024019-6a64-4063-8e97-e77f2f888512";
const browser = await chromium.launch({ channel: "chrome", headless: false });
async function checkJira() {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 980 },
  });
  await page.goto(origin + "/jira/apps/" + id + "/" + environment, {
    waitUntil: "commit",
  });
  console.log(
    process.argv.includes("--create-demo")
      ? "Sign in to create a fictional review request and processing task in FPAY."
      : "Sign in to the demo site in Chrome. This check never creates Jira issues.",
  );
  console.log(
    "If Jira asks for access, review Allow access and complete the consent popup.",
  );
  const frame = page
    .frameLocator('iframe[src*="cdn.prod.atlassian-dev.net"]')
    .first();
  const click = (name: string) =>
    frame.getByRole("button", { name, exact: true }).click();
  await frame
    .getByText("Duplicate suppressed", { exact: true })
    .first()
    .waitFor({ timeout: 300000 });
  if (limited) {
    const response = await page.request.get(
      origin + "/rest/api/3/mypermissions",
      {
        params: {
          projectKey: "FPAY",
          permissions:
            "BROWSE_PROJECTS,ADMINISTER_PROJECTS,ADMINISTER,CREATE_ISSUES,ASSIGN_ISSUES,TRANSITION_ISSUES",
        },
      },
    );
    assert(response.ok(), "Could not verify Jira permissions");
    const { permissions } = await response.json();
    assert.equal(permissions.BROWSE_PROJECTS?.havePermission, true);
    for (const key of ["ADMINISTER_PROJECTS", "ADMINISTER"]) {
      assert.equal(permissions[key]?.havePermission, false, key);
    }
    for (const key of ["CREATE_ISSUES", "ASSIGN_ISSUES", "TRANSITION_ISSUES"]) {
      console.log(key, permissions[key]?.havePermission);
    }
    await click("Security Center");
    await frame.getByLabel("Source key").fill("FPAY-6");
    await click("Trace disclosure");
    await frame
      .getByText(/FPAY-6 · Pricing mechanics/)
      .waitFor({ timeout: 120000 });
    await frame.getByLabel("Source key").fill("FPAY-15");
    await click("Trace disclosure");
    await frame
      .getByText(/FPAY-15 → FPAY-16 → FPAY-17 .* Payment instructions/)
      .waitFor();
    assert.equal(await frame.getByText(/Policy administrator ·/).count(), 0);
    await frame.getByText("Project policy · administrators").click();
    assert.equal(await frame.getByLabel("Additional terms").inputValue(), "");
    assert(
      await frame
        .getByRole("button", { name: "Save project policy" })
        .isDisabled(),
    );
    console.log("Non-admin replay, disclosure and policy UI checks passed.");
    return;
  }
  async function openStudio() {
    await frame
      .getByText("Duplicate suppressed", { exact: true })
      .first()
      .waitFor();
    for (let i = 0; i < 3; i++) {
      await click("Simulation Studio");
      try {
        await frame
          .getByText(/Current suite saved in Jira/)
          .waitFor({ timeout: 8000 });
        if (
          await frame
            .getByRole("button", { name: "Browse Jira workflows" })
            .isVisible()
        )
          return;
      } catch (error) {
        if (i === 2) throw error;
      }
    }
    throw Error("Jira did not finish loading Simulation Studio");
  }
  await click("Explore deployment example");
  await frame.getByText("Can the author approve this deployment?").waitFor();
  await click("Review suite results");
  await click("Time Travel");
  await click("Explore payment example");
  await click("Overview");
  await frame.getByLabel("Redact before sharing").uncheck();
  await click("Pin current guards");
  await frame.getByLabel("Deduplicate by request").uncheck();
  await click("Run 1,000 scenarios");
  await frame.getByText(/0 fixed · 413 new · 31 remaining/).waitFor();
  await frame.getByText("0 of 24 valid controls held").waitFor();
  await click("Rovo Investigator");
  await frame.getByText(/243 failures in the baseline · 444/).waitFor();
  await click("Overview");
  await click("Reset baseline");
  await frame.getByLabel("Redact before sharing").check();
  await frame.getByLabel("Deduplicate by request").check();
  await click("Time Travel");
  await click("Jump to event 5");
  console.log("Deployment guide and pinned release evidence passed.");
  await frame.getByText(/RaceGuard · Explore/).click();
  await click("Finish A first");
  await frame.getByText("B skips").waitFor();
  await click("Overlap reads");
  await frame.getByText("B creates").waitFor();
  await openStudio();
  await frame.locator(".backtest input:not([type=file])").fill("FPAY");
  await click("Read completed work");
  await frame
    .getByLabel("Required stage in history")
    .selectOption({ label: "In Progress" });
  const sample = await frame
    .locator(".observedRoute button:first-child")
    .allTextContents();
  assert(sample.length > 0 && sample.length <= 10);
  await frame.getByLabel("Compare with").selectOption({ label: "Backlog" });
  await frame.getByText(/New hold ·/).waitFor();
  assert.deepEqual(
    await frame.locator(".observedRoute button:first-child").allTextContents(),
    sample,
  );
  await click("Browse Jira workflows");
  await frame
    .locator("select")
    .filter({ hasText: "Software Simplified Workflow for Project FPAY" })
    .selectOption({ label: "Software Simplified Workflow for Project FPAY" });
  await click("Import workflow");
  await frame
    .getByLabel("Required approval status")
    .selectOption({ label: "In Progress" });
  await frame.getByText("Potential bypass", { exact: true }).first().waitFor();
  await click("Run imported paths");
  await frame.getByRole("button", { name: /^Approval bypass/ }).click();
  await frame.getByText("Approval status skipped").first().waitFor();
  await click("Overview");
  await click("Pin current guards");
  await frame.getByLabel("Deduplicate by request").uncheck();
  await frame.getByRole("button", { name: /^New [1-9]/ }).click();
  await frame.locator(".record").first().click();
  await frame.locator("aside").getByLabel("Deduplicate by request").check();
  await frame
    .getByText("Duplicate suppressed", { exact: true })
    .first()
    .waitFor();
  await click("Overview");
  await frame.getByPlaceholder("PAY-123").fill("FPAY-2");
  await click("Find blockers in Teamwork Graph");
  await frame.getByText(/FPAY-1 · Done/).waitFor();
  await click("Security Center");
  await frame.getByLabel("Source key").fill("FPAY-6");
  await click("Trace disclosure");
  await frame.getByText(/FPAY-6 · Pricing mechanics/).waitFor();
  await click("Simulation Studio");
  await frame.getByText(/Current suite saved in Jira/).waitFor();
  await page.reload({ waitUntil: "commit" });
  await openStudio();
  await frame
    .getByRole("button", { name: /#17 .* Jira .* Mixed/ })
    .first()
    .waitFor();
  await click("Rovo Investigator");
  assert(
    await frame.getByRole("button", { name: "Open Rovo Chat" }).isEnabled(),
  );
  console.log(
    "Jira workflow, replay, dependency, disclosure and library checks passed.",
  );
  if (process.argv.includes("--create-demo")) {
    await click("Overview");
    await frame.getByText("Prepare a fictional Jira request").click();
    await frame.getByLabel("Project key").fill("FPAY");
    await click("Create live review request");
    await frame.getByText(/Created FPAY-/).waitFor();
    const key = await frame.getByPlaceholder("PAY-123").inputValue();
    assert(/^FPAY-\d+$/.test(key));
    console.log(
      "Review the fictional request in Jira and move it to Done.",
      key,
    );
    await frame.getByRole("button", { name: key, exact: true }).click();
    await page.waitForFunction(
      async (issue) => {
        const response = await fetch(
          "/rest/api/3/issue/" + issue + "?fields=status",
        );
        return (
          response.ok &&
          (await response.json()).fields.status.statusCategory.key === "done"
        );
      },
      key,
      { timeout: 300000, polling: 3500 },
    );
    await page.bringToFront();
    const race = async (defer: boolean) => {
      await click("Create protected demo task");
      await frame.getByLabel("Defer confirmation").setChecked(defer);
      await click("Confirm Jira creation");
      await frame.getByText("Five attempts · " + key).waitFor();
    };
    await race(true);
    await frame.getByText("4 suppressed", { exact: true }).waitFor();
    await frame.getByText("1 confirmation deferred", { exact: true }).waitFor();
    await page.waitForTimeout(3000);
    await click("Check history and reconcile");
    await frame
      .getByText(/· Reconciled/)
      .first()
      .waitFor();
    await race(false);
    await frame.getByText("5 suppressed", { exact: true }).waitFor();
    console.log(
      "Deferred creation, reconciliation and repeat suppression passed.",
      key,
    );
  }
}
try {
  await checkJira();
} finally {
  await browser.close();
}
