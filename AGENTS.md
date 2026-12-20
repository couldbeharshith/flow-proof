# FlowProof — Reliability engineering for Jira

## Resume on another machine

Read [TODO.md](TODO.md) first. It is the shared work queue and verification record. Pick the first unresolved dependency, verify current Git and Forge state, then work toward the complete judge journey below. Mark completed tasks with `[x]` in TODO.md after checking their acceptance criteria. Record the exact environment, meaningful evidence and remaining limits. Update these instructions when workflows change. Never treat a deploy as proof an integration works.

The canonical repository is [couldbeharshith/flow-proof](https://github.com/couldbeharshith/flow-proof), branch `main`. Use `git status`, fetch and integrate upstream changes without overwriting local work. Commit and push incremental checkpoints when the current user authorizes it. Keep secrets, browser sessions and generated assets out of Git. Never touch `temp/`. Put disposable scripts in `agent_temp/`.

1. Use Node 24 and Bun, then `bun install --frozen-lockfile`. Authenticate with `bunx --package @forge/cli@16.2.0 forge login` on the new machine. Use the registered owner's account or an authorized contributor. Do not register a new app or provision another site.
2. Use `bun run dev` for standalone simulation. Jira bridge, Rovo and Graph require the [installed development app](https://one-atlas-w4m7c.atlassian.net/jira/apps/3b82d5ff-e82e-4d9a-9f26-228c8a9f12c6/af024019-6a64-4063-8e97-e77f2f888512). Sign in within an isolated browser. Never copy login state between machines.
3. Run `bun run build` before `forge lint` and `forge deploy -e development --non-interactive`. Use the same pinned CLI through Bun if global Forge is older. Check `forge install list --json`, upgrade the Jira development install for major versions and reload the actual iframe. The provisioned site originally showed expiry 19 March 2027. Recheck before relying on it.
4. Use project FPAY exclusively for new live demo data. In Overview, prepare a fresh request. FlowProof reports the ticket and assigns it to the signed-in reviewer. Inspect it, transition it to Done and trigger the five attempts. Use a new ticket for every fresh race. Previously processed requests must suppress all repeats. Never alter unrelated projects or invite users for demos.

**Break your workflows before they break your business.** Build for Codegeist 2026, Apps for Software Teams. A payments engineering lead needs to decide whether a Jira automation change is safe to ship. Make that decision possible from reproducible evidence. Use fictional vendor payments throughout. Never move money.

## Review-stage backtest

Simulation Studio reads up to ten recently updated Done issues via asUser for a single project. src/backtest.ts counts visits in the latest completion cycle only. Never infer authorization or approval from a visit. Missing histories, unknown status IDs, discontinuities or over 100 changes are unverified. Return only status paths, stage availability, keys and generic gaps. Use current issue-type status membership to separate unavailable stages from skipped stages. Compare both gates on one in-memory sample. Unavailable or incomplete cases cannot establish a release or new hold. Exclude this sample from KVS, exports and agent prompts. Use Replay this change on a comparable row. src/gates.ts maps only the latest cycle to numbered stages. GateReplay runs entirely in memory with a user-initiated JSON download. Never mix observed gates with generated actors or expose identifiers in gate files. Recheck the history sample before creating more FPAY work because update order matters.

## Expected outcomes

Use Overview → Add checks from this run for representative completion, protective hold, duplicate suppression and redaction checks. Add an individual simulation from Time Travel with the fork reset. For saved cases reopen the case and choose Add regression check. The session list supports 24 checks. Use Download checks to retain a reusable set and Load checks to merge after reload. The FlowProof/checks/1 file carries sanitized policies, route shapes, expected outcomes and reference guards only. Always recompute using current proposed guards. Treat file origin as unverified. src/regression.ts evaluates each sanitized input from the first event against its reference and the current guards. A different policy violation still fails a check. Preserve imported uncertainty. Historical status evidence has its own replay under Simulation Studio.

## Independent release review

For each competition release, ask a separate read-only judge agent to assess the actual implementation, onboarding, test evidence and demo against the [official criteria](https://codegeist2026.devpost.com/rules). Give equal weight to technical implementation, design, potential impact, innovation and presentation. Require a score out of ten for each, the mean, evidence limits and concrete failure cases. Preserve the same rubric between rounds. Fix reproducible issues and ask for reassessment. Record the reviewed commit and results in TODO.md. The internal target is at least 9.5/10. The last reviewed app commit was de6fe13. Never count an agent score as live verification or an official result.

## Verification on each machine

Keep the production fixtures FPAY-15 → FPAY-16 → FPAY-17 intact. They cover deferred confirmation and two-hop disclosure. If the Jira host prompts for access, the tester must review the consent popup. Do not classify consent timeouts as policy denial. Keep FPAY-20 and FPAY-21 as the recorded production race evidence. The latest private cut is FlowProof-demo-Review.mp4 with matching SRT. Both stay local. Lead with REL-3 Time Travel and minimization, follow with Jira import, observed gate comparison, anonymous replay, Rovo, payment regression, recorded MCP evidence, expected outcomes, ContextVault and Graph. End on live RaceGuard. Preserve the disclosure for recorded responses and check ElevenLabs usage rights before public release.

For restricted access checks use Node 24 and `node tests/jira.mts --production --limited`. Sign in as a separate Jira user with FPAY browse access and neither Jira nor project administration. Do not combine with `--create-demo`. The existing non-admin tester can create, assign and transition issues. Recheck actual permissions before reporting coverage. The script checks policy UI visibility without attempting a write. See TODO.md for the separate judge installation check.

The private video uses production browser recordings. Lead with a deployment failure, keep RaceGuard for the final live operation, and label captured MCP responses. Use only original music or licensed audio. Preserve smooth pointer motion, legible English captions and short transitions when recapturing. Do not substitute a slideshow. Use fresh fictional issues for every live race and verify creation independently by JQL.

Production 2.8.0 is installed on the FPAY site. Use `bun tests/jira.mts --production` for a smoke test. Retrieve the current Jira link from [Distribution](https://developer.atlassian.com/console/myapps/3b82d5ff-e82e-4d9a-9f26-228c8a9f12c6/manage/distribution). Copy it without regenerating it. Keep the signed link private. Update [PRIVACY.md](PRIVACY.md) if data use changes. The owner approved production and judge sharing only. Do not submit to Marketplace or Devpost or publish the video without separate approval.

See the judge walkthrough and bonus prerequisites in [TODO.md](TODO.md). The local demo video is intentionally excluded from Git pending publication approval. Preserve the difference between a development or staging installation and a shareable production link.

Run `node tests/jira.mts --staging` against [staging](https://one-atlas-w4m7c.atlassian.net/jira/apps/3b82d5ff-e82e-4d9a-9f26-228c8a9f12c6/233035d9-32c3-469c-bc58-d8fcae26a343). Staging and development share the Jira project but have separate Forge storage. Never process the same source from two installations. Conditional operation locks are per installation. The existing manual FPAY rule targets development.

Use `fnm use 24` with the installed runtime. Run `bun test` for model and mocked Forge checks, `bun run test:ui` with local Chrome for desktop, Jira-width and phone layouts, and `node tests/jira.mts` for an interactive sign-in and read-only Jira checks. The live check writes sanitized regression settings to the signed-in user's library. It depends on the existing FPAY demo fixtures. Never commit a token, authorization link or browser profile.

Use `node tests/jira.mts --create-demo` only when authorized to create new fictional Jira work. It creates a request, waits for the tester to approve it in Jira, runs five competing attempts with deferred confirmation, reconciles the task and checks five retries. If indexing lags, verify the label and history before doing anything else. Deferred confirmation deliberately omits the first saved ticket key. It is a recovery drill, not a real network failure.

For a fast demo, start on seed 17. Show PAY-6 event 5, then open Overview, pin the three guards, remove deduplication, filter New and open a failing case. Re-enable deduplication in the replay. Load the FPAY workflow, select In Progress as the hypothetical review gate and explain why structural paths do not establish permissions. FPAY-2 has a Graph blocker, FPAY-5 has an explicit restriction and FPAY-6 has restricted pricing context with no label. Leave these examples intact for the next session.

The live Jira Automation flow **FlowProof · Process reviewed payment** is manually triggered in FPAY. Its configuration is a separate Custom UI resource under `automation/`. Use **Use triggering work item** to bind the issue key and save the step. The automation runs through its configured account. Do not enable automatic triggering on unrelated spaces.

Production 2.8.0 exposes seven read-only simulation tools through [Forge MCP](https://mcp.atlassian.com/forge/3b82d5ff-e82e-4d9a-9f26-228c8a9f12c6). Use OAuth consent on the demo site and list tools before invoking. Use fictional examples only. The separate flowproof-judge-26.atlassian.net Jira Free installation has no FPAY fixtures. Agents can pass profile payment, deploy or incident for generation, comparison, replay, suggestion and investigation. Pass a shared run reference to investigate an imported suite. The Jira write action must stay out of MCP and Rovo. No secrets are required in a local environment file.

## The experience judges should remember

1. Import a supported Jira workflow in Simulation Studio. Accept exported automation rules when needed. Show observed rules, user-supplied policies, assumptions and unsupported conditions separately. Mark unknown behavior **Unverified**. Never count it as passing.
2. Ask Rovo to check a proposed change. Generate and run 1,000 scenarios from the workflow and policies. Vary actor, amount, approval order, retries, concurrent deliveries and audience. Report actual counts and group failures by cause. Keep an independent approval with a safe destination as a passing control.
3. Open three findings from Overview. A requester approves their own payment, competing events create duplicate processing tickets, and an external request inherits confidential pricing logic. Each finding opens its shortest reproduced sequence with the violated rule and affected work item.
4. **Workflow Time Travel is the flagship.** Scrub or step through events. Show actor, rule, state change and side effect together. Fork at any step, change one condition and replay identical inputs and event order side by side. Highlight the first divergence and explain its downstream effect. Preserve the original.
5. Let a human review proposed corrections individually. Rerun the same suite against the combined changes. Show fixed, remaining, new and unverified outcomes. Save each distinct failure as a reusable regression scenario. Let judges change a policy or event count and obtain fresh results.
6. Demonstrate a real protected Jira action separately from simulation. Five deliveries for one independently approved request should yield one ticket and four recorded suppressions. Show the Jira link and operation history. A different request must still succeed.

On the first live lookup Jira may request consent again. On 2.1.0 the non-admin account needed to grant access and reload the app before tracing FPAY-6 and FPAY-15 successfully. Never retry a write to resolve a consent timeout. Inspect history first.

## Product commitments

- **Simulation Studio** visualizes paths, compares versions and checks missing approvals, self-approval, unreachable states, unintended dead ends and repeatable cycles. Distinguish a suspected loop from a proven one.
- **RaceGuard** explores alternative event orders, identifies repeated operations, serializes competing attempts and records successes, failures and suppressions. Reconcile uncertain outcomes before retrying. Never promise universal exactly-once delivery.
- **ContextVault** uses the Security Center registry of proprietary concepts, aliases and allowed audiences. Detect sensitive meaning even without obvious secrets. Trace supported copies and links, explain the audience mismatch, preview a sanitized alternative and block unsafe protected writes. Minimize retained content and redact evidence before sharing it.
- **Rovo Investigator** answers why a run failed, what could leave a project, what changes under 100 simultaneous requests and which corrections suffice. Cite trace steps and policies. Run proposed fixes before claiming results. Deterministic checks decide outcomes and permissions. Require explicit human approval for changes.
- Keep Overview, Simulation Studio, Time Travel, Security Center and Rovo Investigator connected to the same run. Preserve selection across views. Handle empty, loading, partial access and failure states. Label simulation, observed Jira activity and AI suggestions distinctly. Protection applies only to actions routed through FlowProof.

ContextVault uses source policy for up to ten visible linked items across two hops. The local preview models audiences. Only the explicit semantic review button sends fictional text to Rovo. Never pass live source descriptions. Teamwork Graph relations are enriched with Jira status, project and assignee under user permissions. Project names do not prove team membership.

## Delivery order and competition gates

1. Prioritize a judge-installable Forge app for Jira and the complete experience above. No scripted findings, invented metrics or dependencies on the author's site. Provide a repeatable fictional example on fresh installs.
2. Target all four bonuses. Prioritize a working Rovo agent and callable MCP tools via `rovo:mcp` for generation, simulation, comparison, replay, exposure, concurrency and fix proposals. Demonstrate a real tool invocation. Then use Teamwork Graph to connect a finding to relevant work, owners or policy evidence with permission checks.
3. Defer Marketplace submission. Preserve an unlicensed judge installation path before listing. Retain the listing or review-ticket link for bonus evidence. One submission can win at most one grand prize and one bonus.
4. Defer broad policy libraries, advanced recovery and historical analytics until the core works. Follow global Git and scratch rules. Generated workflow scenarios are a product feature. Add repository tests only on request.

## Working locally

Use Node 24 with Bun. Run `bun run dev` for the local Custom UI and `bun run build` before deploying. Use Forge CLI 16.2 or newer. Keep the registered app ID. Target development on one-atlas-w4m7c.atlassian.net. Never deploy to production or submit a listing without authorization.

## Implementation map and invariants

- Scenario families share the simulator. Deployments use risk 1–100, incidents use reverse severity 1–5, and vendor payments use a dollar threshold. Profiles and permissions are modeled. Only the labeled payment task is writable in Jira.
- Studio can reopen saved cases or load exported evidence. Export removes source text, aliases and status names, and the importer recalculates results. A saved case includes guard masks, scenario, fork and inspected event. Never trust imported totals. The minimizer searches delivery multiplicity while preserving the required route, truncating the witness at its first matching violation.
- Run `bun tests/benchmark.ts` for warm local timings. It measures generation, the unguarded run, smallest guard search and verification without network time. The project policy supports lines of comma-separated aliases followed by optional description and example fields separated by |. Only aliases enforce restrictions.

## Implementation map and invariants

Comparison tracks any new violation bit even when a different violation existed. Use introduced() across clients. Pinned guard settings apply before the fork and on the baseline lane. Changing suite inputs resets the comparison. A rerun of the same settings preserves it. Overview, Time Travel, exports, Rovo and MCP must agree before any comparison row is opened. Derive impact with impact() and one-based divergence with firstDifference(). Never substitute the fork for the first changed event. Count controls from independently reviewed, on-time, single-delivery internal cases on reviewed routes. Check TODO.md for the three-minute challenge.

- `src/race.ts` counts legal read-before-write schedules for up to five concurrent handlers. This is a separate non-atomic receipt model. Never interpret counts as failure probability. The larger burst control still simulates up to 100 deliveries. Imported paths use bounded traversal and Studio can isolate each enabled rule. Preserve unverified coverage for conditions and validators.

- `src/model.ts` owns deterministic case generation and event replay. Guard bits 1, 2 and 4 are independent approval, operation deduplication and redaction. A late fork cannot undo earlier events. Count failed cases separately from overlapping rule violations. Keep a known safe control.
- `src/import.ts` derives representative paths with and without review and recognizes selected Automation actions. Preserve evidence boundaries. Reaching a status alone cannot prove permission checks. Unknown rules, smart values and triggers stay visible as unverified.
- `src/index.ts` hosts Forge resolvers, action handlers, conditional writes and reconciliation. Enforce permissions on the server. Never unlock uncertain operations solely because a search returned no results. History has 30-day retention. A Task, flowproof-demo label and independent reviewer transition are required. The flowproof-restricted label must block creation.
- `web/main.tsx` owns navigation, scenarios, guard selection and replay. `web/Studio.tsx` handles imports. `web/Tools.tsx` separates real operations from simulated events. Keep the native Jira session out of local fixtures. Sanitize regression records, prompts, screenshots and logs.
- `manifest.yml` defines permissions and user entry points. Rovo Chat invoking a Forge action is separate from a third-party MCP request. Demonstrate each independently. Do not present the app as intercepting Jira globally.
- `src/evidence.ts` strips descriptions, project and workflow names, aliases, and actual status names from saved runs. Replay uses the sensitivity result and route shapes. Keep saved suites scoped to the current account. Rovo run references expire in one hour. `web/Vault.tsx` inspects up to ten visible linked items across two hops without persisting Jira text. A link never proves propagation. Admin policies add restrictions and cannot disable built-in protection.

**Deadline** is 22 Dec 2026 at 12 noon PST (20:00 UTC). Equal judging weights cover implementation, design, potential impact, innovation and presentation. Implementation breaks ties first. Show a complete decision in under five minutes on public YouTube. Supply English setup instructions, installation link, feature and Forge explanation, category selections and bonus evidence on Devpost.

Recheck [rules](https://codegeist2026.devpost.com/rules), [resources and agent guides](https://codegeist2026.devpost.com/resources), [Jira action limits](https://developer.atlassian.com/platform/forge/manifest-reference/modules/automation-action/) and [distribution restrictions](https://developer.atlassian.com/platform/forge/distribute-your-apps/) before release.
