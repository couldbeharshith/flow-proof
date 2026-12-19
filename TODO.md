# FlowProof delivery checklist

Update this file whenever work changes. Mark a box complete only after its acceptance check passes. Keep deployment, live validation and submission separate.

## Verified on the development site

- [x] Provision the site, register FlowProof, build the Custom UI and install on Jira.
- [x] Open Time Travel in Jira and launch FlowProof Investigator. Rovo invoked Investigate payment workflow for seed 17, PAY-6 and returned 516 approval, 863 duplicate and 492 disclosure cases. These counts overlap.
- [x] Prepare a fictional app-reported issue in project FPAY. Five attempts before approval were rejected. After the assigned reviewer completed FPAY-1, five attempts created FPAY-2 once with four suppressions. Verify via both history and independent Jira search.
- [x] Publish source, lockfile and handoff on main.

## Expanded release checks

- [x] ContextVault local concept checks, audience preview and UI passed. Added opt-in semantic review, bounded two-hop tracing and Graph dependency roles. Server results still need live validation.

- [x] Local race ordering and workflow branch checks passed on Node 24. Two deliveries yield six legal read/write orders, four with duplicates. Five yield 113,400. Studio can isolate exported rules and show observed checks.
- [x] Development 2.14.0 verified FPAY-2 blocker, FPAY-6 disclosure and Rovo semantic review of fictional indirect fees. Deployed 2.1.0 to staging and production. Local 17 tests, 110 assertions and three screen widths passed.
- [ ] Verify production OAuth calls for all seven read-only MCP tools and imported paths after deployment.
- [ ] Recut private video against the expanded release after live verification.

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
- [x] Replaced the slideshow with a private 119.57-second, 1080p30 captioned recording of production Jira. Reviewed sampled frames and decoded the full file. It shows live browser interactions with cuts between chapters, cursor cues, close-ups and fades. No audio. Keep FlowProof-demo.mp4 and FlowProof-judge-link.txt local.
- [x] Production 2.0.0 owner checks passed for FPAY workflow import, skipped approval, suite restore after reload, new regressions, Rovo investigation (960 to 0 modeled failures), Graph FPAY-2 → FPAY-1, ContextVault FPAY-6 and live FPAY-13 → FPAY-14. Five attempts, four suppressions, one task confirmed via JQL. Preserve these issues. Local rerun passed 14 tests, 92 assertions and UI checks at 1320, 832 and 390 pixels.
- [x] Development 2.13.0 rendered both timeline rows in Jira. The investigator correctly identified duplicate event 5 and fork event 6. A new live attempt group created only FPAY-12 for FPAY-11. Five attempts for FPAY-6 were blocked.
- [x] Prepare English judge steps and bonus evidence below. Rechecked the [rules](https://codegeist2026.devpost.com/rules) and [resources](https://codegeist2026.devpost.com/resources). Deadline is December 22, 2026 at noon Pacific, 20:00 UTC.
- [ ] Obtain owner approval for public video, Marketplace submission and Devpost submission. Supply judge link, public YouTube URL, Forge explanation, category, bonus evidence and full setup steps. A local draft is not a submission.

## Judge walkthrough

FlowProof helps software teams decide whether a Jira workflow change is safe to ship. Its Forge Custom UI compares the same generated events side by side. Deterministic checks enforce policy and explain which paths still require review. Real task creation runs only through the protected action.

1. A Jira Cloud site administrator installs the Forge app from the supplied link. Open Jira → Apps → FlowProof. The built-in fictional dataset requires no project, no payment provider and no API key. All numbers below use the default seed 17.
2. Start in Time Travel on PAY-6. Step from event 4 to 5. Compare a second ticket with a suppressed duplicate. Disable deduplication and repeat. Fork at event 6 to see why a late guard cannot undo a side effect. Reset the fork and restore all guards.
3. Open Overview. Of 1,000 fictional cases, 960 fail at least one rule initially. All three guards remove the modeled violations. Held requests stop before ticket creation. Pin current guards, remove deduplication, filter New and open a regression. Re-enable the guard. Change the seed in Simulation Studio and repeat.
4. For live workflow analysis, use an account with permission to read Jira workflows. Browse workflows, import one with a completion status, select a required intermediate status and run the imported paths. The shortest routes are structural examples. Unsupported conditions, audiences and trigger behavior remain unverified. Optional exported rule JSON is parsed locally.
5. For a live task, use a disposable company-managed project with Task, no extra required fields and a Done transition. Give the reviewer browse, create, assign and transition permissions and ensure the Forge app can create and assign tasks. In Overview choose Prepare a fictional Jira request. Enter the project key, create a request and open it. The assigned reviewer must move it to Done. Return and confirm the five attempts. Expect one task and four suppressions. Check history. A second attempt group suppresses all five. Repeat on a fresh restricted request to verify a block.
6. In Security Center, trace a visible source with direct links. Check a fictional pricing description. Only project or Jira administrators can add terms to the live policy. Service access and permissions determine which links appear.

## Bonus evidence

- **Agents.** On a site with Rovo Chat enabled, open Rovo Investigator and select Open Rovo Chat. The agent calls the simulation action with a one-hour redacted reference. Verify counts against Overview. Find smallest fix checks guard subsets. Applying a proposal affects simulation only.
- **MCP.** An administrator enables the app's MCP tools under Connected apps. Connect an OAuth-compatible client to the endpoint in AGENTS.md and list tools. Invoke the returned investigation tool with seed 17, count 1000, burst 5, limit 10000 and scenario 6. Inspect the duplicate trace and suggested guards. No Jira write tool is exposed.
- **Teamwork Graph.** Link two visible issues with Blocks. Enter the blocked key in Overview and choose Find blockers in Teamwork Graph. The Forge query reads related IDs and Jira supplies the authorized status and owner. Indexing may take time.
- **Marketplace.** Claim only with a listing link or review ticket. Preserve judge installation access before applying.
