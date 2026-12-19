# FlowProof — Reliability engineering for Jira

**Break your workflows before they break your business.** Build for Codegeist 2026, Apps for Software Teams. A payments engineering lead needs to decide whether a Jira automation change is safe to ship. Make that decision possible from reproducible evidence. Use fictional vendor payments throughout. Never move money.

## The experience judges should remember

1. Import a supported Jira workflow in Simulation Studio. Accept exported automation rules when needed. Show observed rules, user-supplied policies, assumptions and unsupported conditions separately. Mark unknown behavior **Unverified**. Never count it as passing.
2. Ask Rovo to check a proposed change. Generate and run 1,000 scenarios from the workflow and policies. Vary actor, amount, approval order, retries, concurrent deliveries and audience. Report actual counts and group failures by cause. Keep an independent approval with a safe destination as a passing control.
3. Open three findings from Overview. A requester approves their own payment, competing events create duplicate processing tickets, and an external request inherits confidential pricing logic. Each finding opens its shortest reproduced sequence with the violated rule and affected work item.
4. **Workflow Time Travel is the flagship.** Scrub or step through events. Show actor, rule, state change and side effect together. Fork at any step, change one condition and replay identical inputs and event order side by side. Highlight the first divergence and explain its downstream effect. Preserve the original.
5. Let a human review proposed corrections individually. Rerun the same suite against the combined changes. Show fixed, remaining, new and unverified outcomes. Save each distinct failure as a reusable regression scenario. Let judges change a policy or event count and obtain fresh results.
6. Demonstrate a real protected Jira action separately from simulation. Five deliveries for one independently approved request should yield one ticket and four recorded suppressions. Show the Jira link and operation history. A different request must still succeed.

## Product commitments

- **Simulation Studio** visualizes paths, compares versions and checks missing approvals, self-approval, unreachable states, unintended dead ends and repeatable cycles. Distinguish a suspected loop from a proven one.
- **RaceGuard** explores alternative event orders, identifies repeated operations, serializes competing attempts and records successes, failures and suppressions. Reconcile uncertain outcomes before retrying. Never promise universal exactly-once delivery.
- **ContextVault** uses the Security Center registry of proprietary concepts, aliases and allowed audiences. Detect sensitive meaning even without obvious secrets. Trace supported copies and links, explain the audience mismatch, preview a sanitized alternative and block unsafe protected writes. Minimize retained content and redact evidence before sharing it.
- **Rovo Investigator** answers why a run failed, what could leave a project, what changes under 100 simultaneous requests and which corrections suffice. Cite trace steps and policies. Run proposed fixes before claiming results. Deterministic checks decide outcomes and permissions. Require explicit human approval for changes.
- Keep Overview, Simulation Studio, Time Travel, Security Center and Rovo Investigator connected to the same run. Preserve selection across views. Handle empty, loading, partial access and failure states. Label simulation, observed Jira activity and AI suggestions distinctly. Protection applies only to actions routed through FlowProof.

## Delivery order and competition gates

1. Prioritize a judge-installable Forge app for Jira and the complete experience above. No scripted findings, invented metrics or dependencies on the author's site. Provide a repeatable fictional example on fresh installs.
2. Target all four bonuses. Prioritize a working Rovo agent and callable MCP tools via `rovo:mcp` for generation, simulation, comparison, replay, exposure, concurrency and fix proposals. Demonstrate a real tool invocation. Then use Teamwork Graph to connect a finding to relevant work, owners or policy evidence with permission checks.
3. Defer Marketplace submission. Preserve an unlicensed judge installation path before listing. Retain the listing or review-ticket link for bonus evidence. One submission can win at most one grand prize and one bonus.
4. Defer broad policy libraries, advanced recovery and historical analytics until the core works. Follow global Git and scratch rules. Generated workflow scenarios are a product feature. Add repository tests only on request.

## Working locally

Use Node 24 with Bun. Run `bun run dev` for the local Custom UI and `bun run build` before deploying. Use Forge CLI 16.2 or newer. Keep the registered app ID. Target development on one-atlas-w4m7c.atlassian.net. Never deploy to production or submit a listing without authorization.

Keep the shared payment model in `src/model.ts` aligned with the Rovo action and UI. Jira imports currently support structural analysis only. Automation exports list rule names. Browser history retains recent synthetic suites. Live demo tasks require a Task issue type, the flowproof-demo label and a completion transition by an assigned reviewer other than the reporter. The flowproof-restricted label must block creation. Never unlock uncertain operations solely because a search returned no results.

**Deadline** is 22 Dec 2026 at 12 noon PST (20:00 UTC). Equal judging weights cover implementation, design, potential impact, innovation and presentation. Implementation breaks ties first. Show a complete decision in under five minutes on public YouTube. Supply English setup instructions, installation link, feature and Forge explanation, category selections and bonus evidence on Devpost.

Recheck [rules](https://codegeist2026.devpost.com/rules), [resources and agent guides](https://codegeist2026.devpost.com/resources), [Jira action limits](https://developer.atlassian.com/platform/forge/manifest-reference/modules/automation-action/) and [distribution restrictions](https://developer.atlassian.com/platform/forge/distribute-your-apps/) before release.
