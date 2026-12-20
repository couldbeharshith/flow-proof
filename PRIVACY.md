# FlowProof privacy policy

FlowProof for Jira Cloud helps teams examine workflow history and create protected follow-up tasks. Avoid entering secrets or payment credentials in Jira, policy terms or prompts.

## What FlowProof processes

- Project selection and history review use project metadata, statuses and changelogs for up to ten visible completed items. Transition inspection maps a selected issue’s current project and issue type to its workflow scheme. Workflow analysis reads Jira configuration and can parse exported automation rules in the browser.
- A downloadable regression records numbered stages, the position of completion and the two requirements. It omits names and Jira identifiers. A distinctive sequence can still be recognizable. Keep exports private. Opening a regression does not fetch Jira data.
- Work item checks can read identifiers, summary, description, links, labels, status history, permissions, reporter and assignee details including account identifiers and display names. Teamwork Graph helps identify dependencies. Disclosure tracing follows up to ten visible linked items across two hops.
- Protected follow-ups are Jira records referencing the source key. Their visibility and retention follow Jira settings. Consider who has access to the destination before creating a task.

## Storage and sharing

FlowProof uses installation-scoped Atlassian Forge storage for project policy terms, operation identifiers, outcomes, issue references and attempt history. Attempts expire after 30 days. Policies and deduplication receipts have no automatic expiry. Receipts exclude raw Jira descriptions. Installations upgraded from previous versions may still contain account-linked test settings until removed. Current versions no longer use those settings.

Asking Rovo about a replay sends the numbered path and requirements. Atlassian processes prompts and results. If an administrator enables external MCP access, a connected client can analyze supplied path data under its own privacy terms. Review client permissions before connecting. FlowProof has no separate developer-hosted backend or advertising service. Atlassian operates Jira, Forge, logging and Rovo.

## Control and contact

Contact your Jira administrator about permissions, removing Jira items or uninstalling FlowProof. Uninstallation is subject to Atlassian's Forge retention and recovery process. For access, correction, deletion or other privacy requests, contact [FlowProof support](https://github.com/couldbeharshith/flow-proof/issues). Issues are public. Request private follow-up without posting account IDs, site details, credentials or confidential material.
