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
- [ ] Verify permission failures, duplicate history, uncertain outcomes, fresh-install onboarding and regression persistence.

## Product and release

- [ ] Test all five screens, imported automation, corrected and failing scenarios, event forks, responsive layouts and saved suites. Include repeatable tests in the repository.
- [ ] Connect protected disclosure checks to project policies and linked work. Measure both false positives and missed risks with fictional examples.
- [ ] Ensure Rovo can investigate the selected run without passing raw confidential content. Validate run coverage for altered settings.
- [ ] Verify judge access from a clean installation. Obtain authorization before production, distribution or Marketplace submission.
- [ ] Record the actual end-to-end demo, supply English setup and bonus evidence, verify deadline and complete Devpost. Publishing and submission require owner approval.
