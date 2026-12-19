# FlowProof delivery checklist

Update this file whenever work changes. Mark a box complete only after its acceptance check passes. Keep deployment, live validation and submission separate.

## Verified on the development site

- [x] Provision the site, register FlowProof, build the Custom UI and install on Jira.
- [x] Open Time Travel in Jira and launch FlowProof Investigator. Rovo invoked Investigate payment workflow for seed 17, PAY-6 and returned 516 approval, 863 duplicate and 492 disclosure cases. These counts overlap.
- [x] Prepare a fictional app-reported issue in project FPAY. Five attempts before approval were rejected. After the assigned reviewer completed FPAY-1, five attempts created FPAY-2 once with four suppressions. Verify via both history and independent Jira search.
- [x] Publish source, lockfile and handoff on main.

## Next live checks

- [ ] Confirm paginated discovery finds Software Simplified Workflow for Project FPAY, run imported paths, and replay a potential bypass with unsupported conditions marked unverified.
- [ ] Verify a new independent request succeeds and a restricted request blocks. Recheck replay of previously processed IDs.
- [ ] Verify a connected Jira blocker through Teamwork Graph. A successful REST fallback is insufficient.
- [ ] Exercise an actual Automation rule and a Rovo MCP tool invocation independently of Rovo Chat.
- [ ] Verify permission failures, duplicate history, uncertain outcomes, fresh-install onboarding and regression persistence.

## Product and release

- [ ] Test all five screens, imported automation, corrected and failing scenarios, event forks, responsive layouts and saved suites. Include repeatable tests in the repository.
- [ ] Connect protected disclosure checks to project policies and linked work. Measure both false positives and missed risks with fictional examples.
- [ ] Ensure Rovo can investigate the selected run without passing raw confidential content. Validate run coverage for altered settings.
- [ ] Verify judge access from a clean installation. Obtain authorization before production, distribution or Marketplace submission.
- [ ] Record the actual end-to-end demo, supply English setup and bonus evidence, verify deadline and complete Devpost. Publishing and submission require owner approval.
