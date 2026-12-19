import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const id = readFileSync("manifest.yml", "utf8").match(
  /ecosystem::app\/([a-f0-9-]+)/,
)?.[1];
const origin = "https://one-atlas-w4m7c.atlassian.net";
const browser = await chromium.launch({ channel: "chrome", headless: false });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 980 },
  });
  await page.goto(
    origin + "/jira/apps/" + id + "/af024019-6a64-4063-8e97-e77f2f888512",
    { waitUntil: "domcontentloaded" },
  );
  console.log(
    "Sign in to the demo site in Chrome. This check never creates Jira issues.",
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
  await click("Simulation Studio");
  await click("Browse Jira workflows");
  await frame
    .locator("select")
    .filter({ hasText: "Software Simplified Workflow for Project FPAY" })
    .selectOption({ label: "Software Simplified Workflow for Project FPAY" });
  await click("Import workflow");
  await frame
    .getByLabel("Required approval status")
    .selectOption({ label: "In Progress" });
  await frame.getByText("Potential bypass", { exact: true }).waitFor();
  await click("Run imported paths");
  await frame.getByRole("button", { name: /^Approval bypass/ }).click();
  await frame.getByText("Approval status skipped").first().waitFor();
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
  await click("Rovo Investigator");
  assert(
    await frame.getByRole("button", { name: "Open Rovo Chat" }).isEnabled(),
  );
  console.log(
    "Jira workflow, replay, dependency, disclosure and library checks passed.",
  );
} finally {
  await browser.close();
}
