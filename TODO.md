# FlowProof delivery checklist

Update this file whenever work changes. Mark a box complete only after its acceptance check passes. Keep deployment, live validation and submission separate.

## Current release · de6fe13

- [x] Development 2.24.0, staging 2.9.0 and production 2.8.0 deployed. Production FPAY passed the live Jira smoke test including workflow import, history comparison, replay, dependency, disclosure and saved library reload. A separate production check downloaded four checks, reloaded, imported, removed deduplication and reproduced PAY-6 event 5. Restoring the guard recovered all four. The 2.4.0 production Rovo response for REL-26 correctly separated the event 1 fork from the event 3 divergence. MCP and live race evidence below come from earlier releases.
- [x] The independent agent scored the code and private recording 9.54/10 using equal weights. Implementation 9.7, design 9.4, impact 9.4, innovation 9.6, presentation 9.6. Previous iterations reached 9.32, 9.46 and 9.48. The judge independently reran 32 tests and the browser checks, inspected code, sampled frames and read subtitles. Authenticated verification was performed separately. No customer savings or independent engineer adoption study is claimed.
- [x] FlowProof-demo-Review.mp4 and matching SRT supersede previous private drafts. Verified 269.7 seconds, 1080p30, stereo 48 kHz, 45 nonoverlapping cues, complete decode, sampled frames and copy hashes. Production footage spans releases. The runner sequence predates Download checks and Load checks. The newest private video stays outside Git. Review the narration and mix by ear and confirm voice usage rights before any publication. No public video, Marketplace or Devpost submission authorized.

## Judge quickstart · Three minutes in Jira

A release engineer is changing how Jira approves deployments. Can an author ship their own change? Can the team stop that path without holding legitimate requests? Start in Jira → Apps → FlowProof on an installed site. The fictional examples require no writes, external credentials or project setup.

1. **Replay the decision.** From Time Travel choose **Explore deployment example**. At REL-3 event 2 the author signs off. Independent review holds the candidate. Choose **Minimize failure** to isolate the two events. Toggle the approval guard and watch the same inputs change. Restore it, save the case and export the evidence.
2. **Challenge the result.** Choose **Explore payment example** → **Overview**. Clear Redact before sharing, pin current guards, then clear Deduplicate by request. Run 1,000 scenarios with seed 17. The baseline has 243 failures and the proposal has 444. Select **New** to inspect 413 cases gaining a violation, including 212 already failing another check. The first such row shows the extra task. Re-enable deduplication to eliminate the regression.
3. **Make the release decision.** The regression raises modeled tasks from 484 to 1,786. Exposure stays at 243 copies. Restoring deduplication alone still leaves those disclosures. Add redaction and check that none of the 24 independently reviewed, single-delivery internal controls are held. These are scenario counts. No production savings are assumed.
4. **Verify on your own inputs.** In Simulation Studio change the seed or import a workflow and require an intermediate review stage. Inspect the remaining unknowns. Use the optional live checks below for Graph, Rovo, MCP and protected Jira creation. The private video ends with five competing attempts against one approved request.

### Compare against observed work

In Simulation Studio enter a project key under **Test a gate against Jira history**. Select **Read completed work**. Use **Compare with** to check a second stage on the same ten or fewer visible Done items. Select **New hold** or **Released** to see which items changed. Unavailable means the selected stage is outside the current issue type. This comparison measures disruption, not the quality of a review. Review the issue links and unverified cases. This tests one proposed visit requirement across the project. Jira status history cannot establish who had approval rights.

- [x] Development 2.19.0, staging and production 2.4.0 deployed. Staging FPAY returned ten fictional completed Jira issues. In Progress would hold nine, Backlog one and Selected for Development ten. FPAY-6 visited In Progress. All ten histories were continuous and complete. Reopening and incomplete history covered locally. 27 tests and 999 assertions passed plus three browser widths.
- [x] Independent review of the 2.2.0 video with sampled frames scored 8.92 including the 2.3.0 app. The old video missed the final disclosure result and did not show the corrected release assessment.

- [x] The stage comparison identifies new holds, releases, unchanged outcomes, unavailable stages and gaps. FPAY-6 changed from completed to held in the In Progress → Backlog comparison on staging and production. **Replay this change** shows the completion at event 2. **Save anonymous regression** and **Open anonymous regression** reproduce the same outcome with numbered stages. No original labels, accounts or keys are required. Development 2.22.0, staging 2.7.0 and production 2.6.0 deployed. All 29 tests and 1,012 assertions passed. Browser tests reopened a downloaded case at three widths and rejected a malformed file.

### Repeat a release check

- [x] On the default payment example choose **Overview → Add checks from this run**. Confirm four preserved checks. Turn off deduplication. Only PAY-6 regresses. Choose **Replay event 5** and compare the first duplicate with the reference suppression. Restore the guard and return to Overview. The required hold stays a pass alongside legitimate completion. Choose an expectation explicitly or reopen a saved simulation and **Add regression check**. Each case uses its own original settings and reference. Imported behavior stays unverified. Use **Download checks** to retain the list across reloads. **Load checks** merges a file into the session and tests the proposed guards currently selected. The release decision still reflects the full current suite.
- [x] Local verification passed 31 tests, 1,023 assertions, both Custom UI builds and Chrome at 1320, 832 and 390 pixels. Automated checks cover malformed files, anonymous download and reopen, expected and unexpected holds, isolated regression, replay and repair.

- [x] Portable regression files round-tripped after browser refresh and preserved the expected outcome and baseline. Tests reject malformed route lengths and policy fields and ignore injected verdicts. 32 tests and 1,028 assertions passed. Browser checks ran on desktop, Jira-width and mobile layouts.

## Verified on the development site

- [x] Provision the site, register FlowProof, build the Custom UI and install on Jira.
- [x] Open Time Travel in Jira and launch FlowProof Investigator. Rovo invoked Investigate payment workflow for seed 17, PAY-6 and returned 516 approval, 863 duplicate and 492 disclosure cases. These counts overlap.
- [x] Prepare a fictional app-reported issue in project FPAY. Five attempts before approval were rejected. After the assigned reviewer completed FPAY-1, five attempts created FPAY-2 once with four suppressions. Verify via both history and independent Jira search.
- [x] Publish source, lockfile and handoff on main.

## Independent judge review

- [x] Corrected pinned baselines across the release summary, replay, JSON export, Rovo and MCP. Added a deployment example, control counts, review guidance and first-divergence evidence. Local Chrome reproduced the quickstart at 1320, 832 and 390 pixels, including the seed 2 late-review counterexample. All 25 tests and 994 assertions passed. Both UI resources built.
- [x] Independent agent review of the local revision moved from 8.48 to 9.02, then 9.06 out of 10 at 246e7c5 after correcting late-review guidance. Implementation 9.2, design 9.2, potential impact 8.9, innovation 9.3 and presentation 8.7. The reviewer inspected code, tests and transcript without watching the entire video or authenticating to Jira. This internal estimate uses the five equal criteria. Impact evidence is synthetic. The private recording predates the new guided shortcut. The publication hold remains in place.

- [x] Rolled out 246e7c5 to development 2.18.0, staging 2.3.0 and production 2.3.0. Forge lint passed and install list showed all four installations up to date. The previous live Rovo, OAuth MCP and payment race results below are for 2.2.0.

- [x] Live production 2.3.0 Chrome check on the original FPAY site passed. Verified the guided deployment, payment masks 3 → 1 after rerun, 413 new and 31 remaining, zero holds among 24 valid controls, Investigator comparison of 243 → 444, workflow import, replay, Graph blocker, disclosure and library reload. Confirmed the Rovo launch control was enabled. This check did not invoke chat or create issues.

## Previous release

- [x] Development 2.16.0, staging and production 2.2.0 deployed. Both production sites saved pinned comparisons and reproduced the baseline suppressing a duplicate while the candidate created one. Incident minimization reduced a five-event trace to two. Verified export/import of REL-3 and restored from the library on development.
- [x] All seven production MCP tools called through an external OAuth client. Payment masks 3 → 1 returned 413 new violations, deploy replay reported event 2, and incident generation and correction returned successfully. Rovo investigated the deployment workflow import. It can confuse a fork with the first divergence, so verify against the displayed trace.
- [x] Non-admin FPAY-15 trace still hid terms and disabled Save. Original-site production Graph plus Jira returned FPAY-20 → FPAY-19 → FPAY-18, two visible open dependents. All three are fictional fixtures.

- [x] Align the comparison UI and MCP on newly introduced violations. Seed 17, masks 3 → 1 now counts 413 cases including 212 with a pre-existing violation. Keep the pinned guard set in replay, forks and shared investigations.
- [x] Local engineering workflows, release decisions, minimum delivery witnesses, reusable cases and sanitized JSON export/import passed UI checks at 1320, 832 and 390 pixels. Across three profiles and 15 seeds, tested all eight guard masks, all 64 payment comparisons and 24 synthetic concept controls. 23 tests and 982 assertions passed. Local warm median 11.5 ms for 1,000 cases and 24.5 ms for 2,000 cases in this run. No network time or user productivity inference.
- [x] Final checks at 1b41d8c passed. Both Custom UI builds, 23 tests with 986 assertions, three browser widths and Forge lint passed. Forge lists four up-to-date installations including production on both sites. Graph, Rovo and external MCP evidence appears above.
- [x] Production 2.2.0 blocked five attempts on FPAY-20 before approval. After the assigned reviewer transitioned it to Done, five attempts created FPAY-21 once and suppressed four duplicates. An independent Jira search for project FPAY and label flowproof-66419 returned only FPAY-21.
- [x] Private FlowProof-demo-Final.mp4 supersedes both 148-second drafts. Production recordings, clearly marked recorded MCP responses, ElevenLabs Sarah narration, original quiet music and a separate 32-cue English SRT. Full decode passed at 182.2 seconds, 1080p30 and stereo 48 kHz. Sampled frames checked and file copy hash verified. Review narration rights before publishing.

## Expanded release checks

- [x] Rechecked production 2.1.0 with the separate account on the original site. Browse allowed, both admin permissions denied. After granting Jira access and reloading, FPAY-6 and the FPAY-15 → FPAY-16 → FPAY-17 trace worked. No policy administrator marker or saved terms appeared and Save was disabled. No unauthorized write was attempted. Staging also loaded the new race control.

- [x] ContextVault local concept checks, audience preview and UI passed. Added opt-in semantic review, bounded two-hop tracing and Graph dependency roles. Server results still need live validation.

- [x] Local race ordering and workflow branch checks passed on Node 24. Two deliveries yield six legal read/write orders, four with duplicates. Five yield 113,400. Studio can isolate exported rules and show observed checks.
- [x] Development 2.14.0 verified FPAY-2 blocker, FPAY-6 disclosure and Rovo semantic review of fictional indirect fees. Deployed 2.1.0 to staging and production. Local 17 tests, 110 assertions and three screen widths passed.
- [x] Production 2.1.0 imported FPAY with two potential bypass paths and live coverage unverified. Rovo returned 516, 863 and 492 overlapping findings. The new Free installation simulated a burst limit of 100, with 993 failing scenarios reduced to zero by guards.
- [x] OAuth client listed and called all seven unsuffixed production tools. Replay diverged at event five. Five-delivery analysis counted 100,800 duplicate-producing orders of 113,400. The original site also lists development variants.
- [x] FPAY-15 blocked five premature attempts. After approval one deferred receipt reconciled to FPAY-16, four competitors and all five retries were suppressed. Independent JQL returned FPAY-16 only. FPAY-17 blocked five approved attempts due to payment instructions. Security Center traced the two visible links from FPAY-15 via FPAY-16 to FPAY-17.
- [x] New private FlowProof-demo.mp4 combines production recordings including live race order controls, recipient changes and two-hop tracing. 148.1 seconds, 1080p30 with English captions and offline synthetic narration. Full decode and sampled frames checked. Review narration before publishing.

## Next live checks

- [x] Development 2.4.0 found Software Simplified Workflow for Project FPAY across 98 workflows. The imported Backlog → Done bypass diverged at event 3 and all 1,000 modeled cases remained unverified for live use.
- [x] Development 2.4.0 created FPAY-4 once for FPAY-3, blocked all five restricted FPAY-5 attempts and suppressed five retries for FPAY-1.
- [x] Development 2.6.0 returned FPAY-1 for FPAY-2 via Teamwork Graph IDs with Jira status, owner and link direction. The live schema rejects title and the kinds filter.
- [x] External OAuth MCP client listed only investigate-payment_development and returned the PAY-6 trace. External exposure is enabled for this demo installation.
- [x] Jira Automation created FPAY-8 from FPAY-7 in 2.95s. Audit e7bfbc8d-3d48-4886-9ef2-336ddef2d427 reported Success. Manual flow named FlowProof · Process reviewed payment.
- [x] Development 2.9.0 passed the signed-in workflow, replay, Graph, source audit and library checks. Development 2.11.0 deployed with pinned comparison and explicit deferred confirmation. Reload Jira before testing it.
- [x] Local checks passed on Node 24 with Bun. 14 tests and 92 assertions cover the model and mocked Forge handlers. These include 100 concurrent calls, denied permissions, changed approvals, lost responses, no or ambiguous matches, late forks and expired Rovo references. Chrome covered 1320, 832 and 390 pixel widths.
- [x] Development 2.11.0 signed-in checks restored both suites on refresh. Five attempts for FPAY-9 gave one deferred receipt and four suppressions. History recovered FPAY-10, all five retries were suppressed and a separate JQL query returned only FPAY-10. This was deliberate deferral, not an induced outage.
- [x] Production 2.0.0 passed `node tests/jira.mts --production --limited` in isolated Chrome with a separate account. Jira confirmed FPAY browse access and denied ADMINISTER and ADMINISTER_PROJECTS. Replay loaded, FPAY-6 showed Pricing mechanics, the administrator indicator was absent, additional terms were empty and Save was disabled. Jira allowed create, assign and transition. This verifies non-admin UI behavior only. No policy write was attempted.

## Product and release

- [x] All five screens passed local Chrome checks at 1320, 832 and 390 pixels. On development 2.9.0 an uploaded synthetic clone rule and unknown component preserved unverified coverage. PAY-93 diverged at event 7 after the fork when deduplication was re-enabled.
- [x] FPAY-6 was blocked from description alone. A temporary project alias flagged FPAY-1 through FPAY-2 and was removed. Four positive and four negative fictional classification controls matched expectations. This small set does not establish real-world accuracy.
- [x] Rovo investigated seed 41, 137 cases and burst 3 via an expiring redacted run reference. It matched 131 failed initially and 59 after independent review and redaction. Test snapshotting without sensitive text via `bun test`.
- [x] Signed-in Chrome checks passed on development 2.13.0 and a clean staging 2.0.0 installation. Staging began with one built-in suite. Both imported FPAY, reproduced a bypass, compared pinned guards, replayed a regression, read FPAY-2's Graph dependency, flagged FPAY-6 and restored the imported suite after a reload.
- [x] Production 2.0.0 deployed and installed on the demo site. Verified live PAY-6, published the privacy notice, enabled sharing with anyone for Jira and opened the signed Get app page as the owner.
- [x] Separate site admin installed via the signed Jira link on flowproof-judge-26.atlassian.net. Both production installations loaded 2.1.0, reproduced 413 new regressions without deduplication, replayed suppression, checked race orders and replaced vendor bank details. Suite save acknowledged on both sites.
- [x] Superseded the old silent draft. Keep FlowProof-demo.mp4 and FlowProof-judge-link.txt local.
- [x] Production 2.0.0 owner checks passed for FPAY workflow import, skipped approval, suite restore after reload, new regressions, Rovo investigation (960 to 0 modeled failures), Graph FPAY-2 → FPAY-1, ContextVault FPAY-6 and live FPAY-13 → FPAY-14. Five attempts, four suppressions, one task confirmed via JQL. Preserve these issues. Local rerun passed 14 tests, 92 assertions and UI checks at 1320, 832 and 390 pixels.
- [x] Development 2.13.0 rendered both timeline rows in Jira. The investigator correctly identified duplicate event 5 and fork event 6. A new live attempt group created only FPAY-12 for FPAY-11. Five attempts for FPAY-6 were blocked.
- [x] Prepare English judge steps and bonus evidence below. Rechecked the [rules](https://codegeist2026.devpost.com/rules) and [resources](https://codegeist2026.devpost.com/resources). Deadline is December 22, 2026 at noon Pacific, 20:00 UTC.
- [ ] Obtain owner approval for public video, Marketplace submission and Devpost submission. Supply judge link, public YouTube URL, Forge explanation, category, bonus evidence and full setup steps. A local draft is not a submission.

## Submission draft for owner review

**Apps for Software Teams** · FlowProof — Break your workflows before they break your business.

A vendor payment enters Jira twice. A reviewer can approve their own request. A copy to external support carries confidential pricing. How would a software team catch those regressions before shipping an automation change?

FlowProof turns a proposed change into a repeatable test. Replay the same events in Workflow Time Travel, fork at the first divergence and compare the results. Pin a baseline and every new regression opens directly in the debugger. In the fictional example, removing one guard reintroduces 413 failures. Teams can change the seed and policy themselves.

Forge hosts the Custom UI, resolvers and protected Jira Automation action. RaceGuard uses a conditional Forge storage write to claim a request. ContextVault evaluates the proposed destination and protects task creation with deterministic rules. Rovo explains evidence and suggests a rewrite on request. A human decides which corrections to try. The app neither moves money nor intercepts unrelated Jira actions.

For the live evidence, we deliberately deferred confirmation of an approved task. Jira search found one task, FlowProof recovered its key, and five retries were suppressed. Imported paths remain unverified wherever Jira permissions, rule execution or actors cannot be established. The built-in demonstration needs no test fixtures on the judge's site.

## Judge walkthrough

FlowProof helps software teams decide whether a Jira workflow change is safe to ship. Its Forge Custom UI compares the same generated events side by side. Deterministic checks enforce policy and explain which paths still require review. Real task creation runs only through the protected action.

1. A Jira Cloud site administrator installs the Forge app from the supplied link. Open Jira → Apps → FlowProof. The built-in fictional dataset requires no project, no payment provider and no API key. All numbers below use the default seed 17.
2. For the engineering example, select the deployment profile in Simulation Studio. Open REL-3 in Time Travel. Compare the author's approval at event 2, minimize the witness, save it and export the sanitized JSON. Reimport it and inspect the same decision. Switch back to payments for the following checks.
3. Start in Time Travel on PAY-6. Step from event 4 to 5. Compare a second ticket with a suppressed duplicate. Disable deduplication and repeat. Fork at event 6 to see why a late guard cannot undo a side effect. Reset the fork and restore all guards.
4. Open Overview. Of 1,000 fictional cases, 960 fail at least one rule initially. All three guards remove the modeled violations. Held requests stop before ticket creation. Pin current guards, remove deduplication, filter New and open a regression. Re-enable the guard. Change the seed in Simulation Studio and repeat.
5. For live workflow analysis, use an account with permission to read Jira workflows. Browse workflows, import one with a completion status, select a required intermediate status and run the imported paths. The shortest routes are structural examples. Unsupported conditions, audiences and trigger behavior remain unverified. Optional exported rule JSON is parsed locally.
6. For a live task, use a disposable company-managed project with Task, no extra required fields and a Done transition. Give the reviewer browse, create, assign and transition permissions and ensure the Forge app can create and assign tasks. In Overview choose Prepare a fictional Jira request. Enter the project key, create a request and open it. The assigned reviewer must move it to Done. Return and confirm the five attempts. Expect one task and four suppressions. Check history. A second attempt group suppresses all five. Repeat on a fresh restricted request to verify a block.
7. In Security Center, trace a visible source with direct links. Check a fictional pricing description. Only project or Jira administrators can add terms to the live policy. Service access and permissions determine which links appear.

For first use, if Jira prompts for access, review Allow access and finish consent in the popup. Reload FlowProof after granting access if needed.

## Bonus evidence

- **Agents.** On a site with Rovo Chat enabled, open Rovo Investigator and select Open Rovo Chat. The agent calls the simulation action with a one-hour redacted reference. Verify counts against Overview. Find smallest fix checks guard subsets. Applying a proposal affects simulation only.
- **MCP.** An administrator enables the app's MCP tools under Connected apps. Connect an OAuth-compatible client to the endpoint in AGENTS.md and list tools. Invoke the returned investigation tool with seed 17, count 1000, burst 5, limit 10000 and scenario 6. Inspect the duplicate trace and suggested guards. No Jira write tool is exposed.
- **Teamwork Graph.** Link two visible issues with Blocks. Enter the blocked key in Overview and choose Find blockers in Teamwork Graph. The Forge query reads related IDs and Jira supplies the authorized status and owner. Indexing may take time.
- **External tools.** Select the production installation in Connected apps → View app details → Enable tools. Authorize the client for that site. Use unsuffixed names when several installations share a site. Try generate-tests, replay-failure (scenario 6), simulate-concurrency (burst 5), compare-workflows (baseline 7 and proposal 5), check-data-exposure (example “beneficiary changed bank details”), suggest-policy-fix and investigate-payment. Guard bits are 1 for approval, 2 for deduplication and 4 for redaction.
- **Jira Automation.** In the disposable space, create a manual rule. Add the FlowProof protected payment action, select Use triggering work item and save the step. Choose an actor with browse and create access. Run only on an approved, labeled fictional source that no other installation has processed. Inspect the audit log and the history in the matching installation.
- **Marketplace.** Claim only with a listing link or review ticket. Preserve judge installation access before applying.
