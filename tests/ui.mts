import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  root: "web",
  server: { host: "127.0.0.1", port: 5274, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1320, 832, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(5000);
    await page.goto("http://127.0.0.1:5274");
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    const check = async () =>
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await page
      .getByText("Duplicate suppressed", { exact: true })
      .first()
      .waitFor();
    await check();
    await click("Overview");
    await click("Add checks from this run");
    await page.getByText("4 preserved", { exact: true }).waitFor();
    await page.getByLabel("Deduplicate by request").uncheck();
    await page.getByText("1 regressed", { exact: true }).waitFor();
    await check();
    const checkDownload = page.waitForEvent("download");
    await click("Download checks");
    const checkFile = await (await checkDownload).path();
    await page.reload();
    await click("Overview");
    await page.getByLabel("Load checks").setInputFiles(checkFile);
    await page.getByText("4 preserved", { exact: true }).waitFor();
    await page.getByLabel("Deduplicate by request").uncheck();
    await page.getByText("1 regressed", { exact: true }).waitFor();
    await click("Replay event 5");
    await page.getByText(/First divergence at event 5/).waitFor();
    await page.locator("aside").getByLabel("Deduplicate by request").check();
    await click("Overview");
    await page.getByText("4 preserved", { exact: true }).waitFor();
    await click("Clear checks");
    await click("Time Travel");
    await click("Explore deployment example");
    await click("Explore payment example");
    await page.getByText(/RaceGuard · Explore/).click();
    await click("Finish A first");
    await page.getByText("B skips").waitFor();
    await check();
    await click("Overlap reads");
    await page.getByText("B creates").waitFor();
    await page.getByText(/RaceGuard · Explore/).click();
    await click("Explore deployment example");
    await page.getByText("Can the author approve this deployment?").waitFor();
    await page.getByText(/First divergence at event 2/).waitFor();
    await check();
    await click("Review suite results");
    await click("Simulation Studio");
    await page.getByLabel("Replay seed").fill("2");
    await click("Generate and run");
    await click("Time Travel");
    await page.getByLabel("Replay scenario").selectOption("2");
    await page.getByText("Review arrives after processing").first().waitFor();
    assert.equal(await page.locator(".caseGuide").count(), 0);
    await click("Explore payment example");
    await click("Restart");
    await click("Next");
    await click("Fork at event 2");
    await click("Overview");
    await check();
    await page.getByLabel("Redact before sharing").uncheck();
    await click("Pin current guards");
    await page.getByLabel("Deduplicate by request").uncheck();
    await click("Run 1,000 scenarios");
    await page.getByText(/0 fixed · 413 new · 31 remaining/).waitFor();
    await page.getByText("0 of 24 valid controls held").waitFor();
    await click("Rovo Investigator");
    await page.getByText(/243 failures in the baseline · 444/).waitFor();
    await click("Time Travel");
    const exported = page.waitForEvent("download");
    await click("Export evidence");
    const evidence = JSON.parse(
      await readFile(await (await exported).path(), "utf8"),
    );
    assert.deepEqual(
      [
        evidence.point.baseline,
        evidence.point.mask,
        evidence.before,
        evidence.after,
        evidence.newCases,
      ],
      [3, 1, 243, 444, 413],
    );
    assert.deepEqual(evidence.impact.tasks, [484, 1786]);
    await click("Overview");
    await click("Reset baseline");
    await page.getByLabel("Redact before sharing").check();
    await page.getByLabel("Deduplicate by request").check();
    await click("Pin current guards");
    await page.getByLabel("Deduplicate by request").uncheck();
    await page.getByRole("button", { name: /^New [1-9]/ }).click();
    await page.locator(".record").first().click();
    assert.deepEqual(await page.locator(".node.now b").allTextContents(), [
      "Duplicate suppressed",
      "Ticket created",
    ]);
    await page.locator("aside").getByLabel("Deduplicate by request").check();
    await page.getByText(/Identical execution/).waitFor();
    assert.deepEqual(await page.locator(".node.now b").allTextContents(), [
      "Duplicate suppressed",
      "Duplicate suppressed",
    ]);
    await click("Simulation Studio");
    await check();
    const loadGate = (path: number[]) =>
      page.getByLabel("Open anonymous regression").setInputFiles({
        name: "flowproof-gates.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            format: "FlowProof/gates/1",
            gates: [1, 3],
            path,
            completion: 1,
          }),
        ),
      });
    await loadGate([1, 2]);
    await page
      .getByText("Completion outcomes diverge at event 2.", { exact: false })
      .waitFor();
    await check();
    await click("1 · Stage 1");
    assert.deepEqual(await page.locator(".gateLane h3").allTextContents(), [
      "Visited",
      "Waiting",
    ]);
    await click("2 · Stage 2 (Done)");
    assert.deepEqual(await page.locator(".gateLane h3").allTextContents(), [
      "Completed",
      "Held",
    ]);
    const gateDownload = page.waitForEvent("download");
    await click("Save anonymous regression");
    const exportedGate = await (await gateDownload).path();
    await loadGate([1, 9]);
    await page
      .getByText("Choose a valid FlowProof gate regression file.")
      .waitFor();
    await page
      .getByLabel("Open anonymous regression")
      .setInputFiles(exportedGate);
    await click("Close replay");
    await page.getByLabel("Replay seed").fill("29");
    await page.getByLabel("Generated scenarios").fill("200");
    await click("Generate and run");
    await page.getByText("200 scenarios", { exact: true }).waitFor();
    await click("Security Center");
    await check();
    await page.getByLabel("Source description").fill("Private Orchid 109192");
    await page.getByText(/Restricted · replace/).waitFor();
    await page.getByLabel("Preview recipient").selectOption("Finance");
    assert((await page.locator("blockquote").innerText()).includes("109192"));
    await page.getByLabel("Preview recipient").selectOption("Vendor");
    assert(!(await page.locator("blockquote").innerText()).includes("109192"));
    await click("Apply to simulation");
    assert(
      !(await page.evaluate(() =>
        localStorage.getItem("regressions")?.includes("109192"),
      )),
    );
    await click("Rovo Investigator");
    await check();
    await click("Find smallest fix");
    await click("Apply to simulation and replay");
    await click("Jump to event 1");
    assert(
      (await page.locator(".trace-map span").first().boundingBox())!.width > 0,
    );
    assert.equal(
      await page.getByLabel("Event", { exact: true }).inputValue(),
      "0",
    );
    await click("Rovo Investigator");
    await click("Simulate 100 deliveries");
    await page.reload();
    await click("Simulation Studio");
    await page
      .getByText(/#29 .*100 deliveries/)
      .first()
      .waitFor();
    for (const profile of ["deploy", "incident"]) {
      await page.getByLabel("Scenario family").selectOption(profile);
      await page.getByLabel("Require review at every level").check();
      await click("Generate and run");
      await page.getByText("Simulation clear", { exact: true }).waitFor();
      await page
        .getByRole("button", { name: /^(Approval|Escalation) bypass/ })
        .first()
        .click();
      await click("Focus replay");
      await click("Minimize failure");
      await page.getByText(/failure reproduced/).waitFor();
      await check();
      await click("Exit focus");
      await click("Save case");
      const download = page.waitForEvent("download");
      await click("Export evidence");
      const file = await (await download).path();
      await click("Simulation Studio");
      await page.getByLabel("Open shared evidence").setInputFiles(file);
      await page.getByText("Minimize failure", { exact: true }).waitFor();
      await click("Simulation Studio");
      await page
        .getByRole("button", { name: /Case (REL|INC)-/ })
        .first()
        .click();
      await click("Simulation Studio");
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      width,
      "five screens, replay, saved settings and redaction passed",
    );
  }
} finally {
  await browser.close();
  await server.close();
}
