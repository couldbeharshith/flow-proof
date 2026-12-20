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
  console.log(
    "Sign in to the FPAY site. No Jira writes. Suite checks save personal regressions.",
  );
  const f = page
    .frameLocator('iframe[src*="cdn.prod.atlassian-dev.net"]')
    .first();
  const click = (name: string) =>
    f.getByRole("button", { name, exact: true }).click();
  await f.getByText("Test a workflow change").waitFor({ timeout: 300000 });
  await page.bringToFront();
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
  if (process.argv.includes("--suite")) {
    await f.getByLabel(/Only allow entry into Done/).check();
    await f.getByText(/0 potential bypass paths/).waitFor();
    const preview = f.locator(".rehearsal");
    await preview.locator("summary").click();
    await preview.getByLabel("Project key").fill("FPAY");
    await click("Check completions");
    await preview.locator(".recentEdge").first().waitFor();
    assert.equal(await preview.locator(".recentEdge").count(), total);
    if (process.argv.includes("--measure-history")) {
      const readRows = () =>
        preview
          .locator(".recentEdge")
          .evaluateAll((elements) =>
            elements.map((e) => [
              e.firstElementChild!.textContent!,
              e.lastElementChild!.textContent!,
            ]),
          );
      const expected = await readRows();
      const item = await page.context().newPage();
      try {
        await item.goto(origin + "/browse/FPAY-28", {
          waitUntil: "domcontentloaded",
        });
        await item.getByText("History", { exact: true }).first().waitFor();
        const start = Date.now();
        for (const [key, outcome] of expected) {
          assert.match(key, /^FPAY-\d+$/);
          await item.goto(origin + "/browse/" + key, { waitUntil: "commit" });
          await item.getByText("History", { exact: true }).first().click();
          const event = item
            .locator('[data-testid*="transition-history-item.history-item"]')
            .first();
          try {
            await event.waitFor({ timeout: 5000 });
          } catch {
            await item.getByText("History", { exact: true }).first().click();
            await event.waitFor({ timeout: 10000 });
          }
          const edge = (await event.innerText())
            .split("\n")
            .filter((v) => /^(In Progress|Backlog|Done)$/i.test(v));
          assert.deepEqual(edge, [
            outcome === "Retained" ? "In Progress" : "Backlog",
            "Done",
          ]);
        }
        const historiesMs = Date.now() - start;
        await page.bringToFront();
        const recheck = Date.now();
        await click("Check completions");
        await preview.locator(".recentEdge").first().waitFor();
        const recheckMs = Date.now() - recheck;
        assert.deepEqual(await readRows(), expected);
        console.log({ items: expected.length, historiesMs, recheckMs });
      } finally {
        await item.close();
      }
    }
    // FPAY has one Done status with a global incoming transition.
    for (const row of await preview.locator(".recentEdge").all()) {
      const key = await row.locator("b").first().innerText();
      assert.match(key, /^FPAY-\d+$/);
      const response = await page.request.get(
        origin + "/rest/api/3/issue/" + key + "/changelog?maxResults=100",
      );
      assert(response.ok());
      const history = await response.json();
      assert(history.isLast && history.total === history.values.length);
      const latest = history.values
        .flatMap(
          (entry: {
            items: { fieldId: string; fromString: string; toString: string }[];
          }) => entry.items,
        )
        .filter((change: { fieldId: string }) => change.fieldId === "status")
        .at(-1);
      assert.equal(latest?.toString, "Done");
      assert.equal(
        await row.locator("span").innerText(),
        latest.fromString + " → Done",
      );
      assert.equal(
        await row.locator("b").last().innerText(),
        latest.fromString === "In Progress" ? "Retained" : "Would block",
      );
    }
    const note = decodeURIComponent(
      (await preview.locator("a").getAttribute("href"))!,
    );
    assert.match(note, /completion steps/);
    assert.doesNotMatch(note, /FPAY|Backlog|In Progress/);
    await f.getByLabel(/Only allow entry into Done/).uncheck();
    await preview.waitFor({ state: "detached" });
    await f.getByLabel("Create a task", { exact: true }).check();
    await f.getByLabel("Copy the description to another audience").check();
    await click("Test these paths");
    await f.getByLabel("Policy family").selectOption("payment");
    await f
      .getByLabel("Text to test for disclosure")
      .fill("Supplier bank details");
    const count = f.getByLabel("Number of tests");
    await count.fill("1");
    await f.getByText(/get all five review/).waitFor();
    await count.fill("1000");
    await click("Run 1,000 tests");
    await f.getByText("0 failed in proposal", { exact: true }).waitFor();
    assert.equal(
      await f.locator(".findings button:visible:enabled").count(),
      3,
    );
    await f
      .locator(".suiteBody p[role=status]")
      .filter({ hasText: /All scenarios saved/ })
      .waitFor();
    await click("Add checks from this run");
    await f.getByText("Checks saved to your Jira account.").waitFor();
    const checks = await f.locator(".checkRow").count();
    assert(checks > 0);
    await click("Download checks");
    await f.locator(".findings button:visible").nth(1).click();
    await f.getByLabel("Replay scenario").fill("568");
    await click("Go");
    await f
      .getByText(/PAY-568 ·/)
      .first()
      .waitFor();
    await click("Shortest trace");
    await click("Minimize failure");
    await f.locator(".reduction").waitFor();
    await click("Restart");
    await click("Next");
    await click("Fork at event 2");
    await click("Reset fork from event 2");
    await click("Save case");
    await f.getByText(/Case saved in Test Studio/).waitFor();
    const capture = page.waitForEvent("download");
    await click("Export evidence");
    const file = readFileSync(await (await capture).path(), "utf8");
    assert.doesNotMatch(
      file,
      /FPAY|Supplier bank details|Backlog|In Progress/i,
    );
    const report = JSON.parse(file);
    assert(
      report.after === 0 &&
        report.before > 0 &&
        report.decision === "Unverified",
    );
    await click("Security Center");
    await f.getByText("payment instructions", { exact: true }).waitFor();
    await click("Rovo Investigator");
    await click("Find smallest fix");
    await click("Apply to simulation and replay");
    await click("Overview");
    await click("Pin current guards");
    await f
      .locator(".columns:visible")
      .getByLabel("Deduplicate by request", { exact: true })
      .first()
      .uncheck();
    await f.getByRole("button", { name: /^New [1-9]/ }).waitFor();
    await click("Test Studio");
    await f.getByLabel("Open shared evidence").setInputFiles({
      name: "evidence.json",
      mimeType: "application/json",
      buffer: Buffer.from(file),
    });
    await f.locator(".branchView").waitFor();
    await click("Overview");
    await page.reload({ waitUntil: "commit" });
    await f
      .locator(".savedRun")
      .filter({ hasText: "#" + report.settings.seed })
      .first()
      .click();
    await click("Overview");
    await f.locator(".checkRow").first().waitFor();
    assert.equal(await f.locator(".checkRow").count(), checks);
  }
  console.log(
    "History, gate replay, file, completion evidence, Graph, disclosure and workflow checks passed.",
  );
}
try {
  await checkJira();
} finally {
  await browser.close();
}
