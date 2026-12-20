import { chromium } from "playwright-core";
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
    const p = await browser.newPage({ viewport: { width, height: 960 } });
    p.setDefaultTimeout(4500);
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (name: string) =>
      p.getByRole("button", { name, exact: true }).click();
    const check = async () => {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.doesNotMatch(
        await p.locator("body").innerText(),
        /Explore payment example|demo mode|FPAY|Orchid/i,
      );
    };
    await p.goto("http://127.0.0.1:5274");
    await p.getByText("Test a workflow change").waitFor();
    await check();
    for (const card of await p.locator(".setupGrid section").all()) {
      const padding = await card.evaluate((el) =>
        ["paddingLeft", "paddingRight", "paddingTop", "paddingBottom"].map(
          (k) =>
            parseFloat(
              getComputedStyle(el).getPropertyValue(
                k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()),
              ),
            ),
        ),
      );
      assert(padding.every((value) => value >= 16));
    }
    assert.equal(await p.getByLabel("Policy family").inputValue(), "");
    await p.getByLabel("Policy family").selectOption("payment");
    await p
      .getByLabel("Text to test for disclosure")
      .fill("Vendor bank details");
    await click("Run 1,000 tests");
    await p.getByText("Guard impact").waitFor();
    await check();
    await click("Add checks from this run");
    await click("Open Time Travel");
    const chart = p.getByRole("group", { name: "Workflow event map" });
    await chart
      .getByRole("button", { name: "Inspect event 1", exact: true })
      .click();
    assert.equal(
      await p.getByLabel("Event", { exact: true }).inputValue(),
      "0",
    );
    await chart
      .getByRole("button", { name: "Inspect event 2", exact: true })
      .click();
    assert.equal(
      await p.getByLabel("Event", { exact: true }).inputValue(),
      "1",
    );
    await check();
    await click("Security Center");
    await p
      .getByLabel("Source description")
      .fill("Their anniversary unlocks the private agreement.");
    await p.getByText(/None detected/).waitFor();
    await p.getByLabel("Treat this description as restricted").check();
    await click("Apply to simulation");
    await p
      .getByRole("button", { name: /Restricted disclosure/ })
      .first()
      .waitFor();
    assert(
      await p
        .getByRole("button", { name: /Restricted disclosure/ })
        .first()
        .isEnabled(),
    );
    await click("Review history");
    await p.getByText("Review completed work").waitFor();
    await check();
    assert(await p.getByText("Read completed work").isDisabled());
    const file = p.getByLabel("Open anonymous regression");
    const upload = (path: number[]) =>
      file.setInputFiles({
        name: "gate.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            format: "FlowProof/gates/1",
            path,
            completion: 1,
            gates: [1, 3],
          }),
        ),
      });
    await upload([1, 2]);
    await p.getByText(/differ at completion event 2/).waitFor();
    await check();
    await click("1 · Stage 1");
    assert.deepEqual(await p.locator(".gateLane h3").allTextContents(), [
      "Visited",
      "Waiting",
    ]);
    await click("2 · Stage 2 (Done)");
    assert.deepEqual(await p.locator(".gateLane h3").allTextContents(), [
      "Stage satisfied",
      "Stage missing",
    ]);
    const dl = p.waitForEvent("download");
    await click("Save anonymous regression");
    const saved = await (await dl).path();
    await upload([1, 9]);
    await p.getByText(/Choose a valid/).waitFor();
    await file.setInputFiles(saved);
    await click("Close replay");
    await click("Workflow paths");
    await check();
    await click("Work item");
    await p.getByLabel("Jira issue key").fill("TEAM-1");
    await click("Inspect");
    await check();
    await click("Create protected follow-up");
    await click("Cancel");
    await click("Trace disclosure");
    await p.getByText(/Open FlowProof from Apps/).waitFor();
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      width,
      "empty installation, replay, reopen, workflow and protected controls passed",
    );
  }
} finally {
  await browser.close();
  await server.close();
}
