# FlowProof delivery checklist

Update this file whenever work changes. Mark a box complete only after its acceptance check passes. Keep deployment, live validation and submission separate.

## Verified on the development site

- [x] Provision the site, register FlowProof, build the Custom UI and install on Jira.
- [x] Open Time Travel in Jira and launch FlowProof Investigator. Rovo invoked Investigate payment workflow for seed 17, PAY-6 and returned 516 approval, 863 duplicate and 492 disclosure cases. These counts overlap.
- [x] Prepare a fictional app-reported issue in project FPAY. Five attempts before approval were rejected. After the assigned reviewer completed FPAY-1, five attempts created FPAY-2 once with four suppressions. Verify via both history and independent Jira search.
- [x] Publish source, lockfile and handoff on main.

## Next live checks

- [x] Development 2.4.0 found Software Simplified Workflow for Project FPAY across 98 workflows. The imported Backlog → Done bypass diverged at event 3 and all 1,000 modeled cases remained unverified for live use.
- [x] Development 2.4.0 created FPAY-4 once for FPAY-3, blocked all five restricted FPAY-5 attempts and suppressed five retries for FPAY-1.
- [x] Development 2.6.0 returned FPAY-1 for FPAY-2 via Teamwork Graph IDs with Jira status, owner and link direction. The live schema rejects title and the kinds filter.
- [x] External OAuth MCP client listed only investigate-payment_development and returned the PAY-6 trace. External exposure is enabled for this demo installation.
- [x] Jira Automation created FPAY-8 from FPAY-7 in 2.95s. Audit e7bfbc8d-3d48-4886-9ef2-336ddef2d427 reported Success. Manual flow named FlowProof · Process reviewed payment.
- [x] Development 2.9.0 passed the signed-in workflow, replay, Graph, source audit and library checks. Development 2.11.0 deployed with pinned comparison and explicit deferred confirmation. Reload Jira before testing it.
- [x] Local checks passed on Node 24 with Bun. 13 tests and 89 assertions cover the model and mocked Forge handlers. These include 100 concurrent calls, denied permissions, changed approvals, lost responses, no or ambiguous matches and expired Rovo references. Chrome covered 1320, 832 and 390 pixel widths.
- [x] Development 2.11.0 signed-in checks restored both suites on refresh. Five attempts for FPAY-9 gave one deferred receipt and four suppressions. History recovered FPAY-10, all five retries were suppressed and a separate JQL query returned only FPAY-10. This was deliberate deferral, not an induced outage.
- [ ] Verify access from a separate limited-permission user. Do not invite anyone without approval. A denied action against a mock cannot establish real Jira access control.

## Product and release

- [x] All five screens passed local Chrome checks at 1320, 832 and 390 pixels. On development 2.9.0 an uploaded synthetic clone rule and unknown component preserved unverified coverage. PAY-93 diverged at event 7 after the fork when deduplication was re-enabled.
- [x] FPAY-6 was blocked from description alone. A temporary project alias flagged FPAY-1 through FPAY-2 and was removed. Four positive and four negative fictional classification controls matched expectations. This small set does not establish real-world accuracy.
- [x] Rovo investigated seed 41, 137 cases and burst 3 via an expiring redacted run reference. It matched 131 failed initially and 59 after independent review and redaction. Test snapshotting without sensitive text via `bun test`.
- [ ] Verify judge access from a clean installation. Obtain authorization before production, distribution or Marketplace submission.
- [ ] Record the actual end-to-end demo, supply English setup and bonus evidence, verify deadline and complete Devpost. Publishing and submission require owner approval.
