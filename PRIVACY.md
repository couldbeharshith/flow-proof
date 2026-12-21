# FlowProof privacy policy

FlowProof for Jira Cloud helps teams test proposed changes, examine workflow history and create protected follow-up tasks. Avoid entering secrets or payment credentials in Jira, policy terms or prompts.

## What FlowProof processes

- Project selection and history review use project metadata, statuses and changelogs for up to ten visible completed items. Transition inspection maps a selected issue’s current project and issue type to its workflow scheme. Workflow analysis reads Jira configuration and can parse exported automation rules in the browser.
- A downloadable regression records numbered stages, the position of completion and the two requirements. It omits names and Jira identifiers. A distinctive sequence can still be recognizable. Keep exports private. Opening a regression does not fetch Jira data.
- Work item checks can read identifiers, summary, description, links, labels, status history, permissions, reporter and assignee details including account identifiers and display names. Teamwork Graph helps identify dependencies. Disclosure tracing follows up to ten visible linked items across two hops.
- Protected follow-ups are Jira records referencing the source key. Their visibility and retention follow Jira settings. Consider who has access to the destination before creating a task.

- Test generation uses policy settings, selected routes and optional test text. Classification runs locally unless you explicitly ask for semantic review. That action sends up to 800 characters of the test description and the chosen audiences to Rovo. Use non-sensitive text only. The live issue description is never supplied to this action.
- Test evidence and check downloads contain generated cases, policy parameters, guard choices, sensitivity decisions and numbered route shapes. They exclude original descriptions, aliases and Jira status names. Review these files before sharing.

## Storage and sharing

FlowProof uses installation-scoped Atlassian Forge storage for project policy terms, operation identifiers, outcomes, issue references and attempt history. Attempts expire after 30 days. Policies and deduplication receipts have no automatic expiry. Receipts exclude raw Jira descriptions. Test suites, replay positions and regression expectations are saved in Forge under your account ID, with no automatic expiry. They omit original test text, aliases and Jira names. Older installations may retain previous suites. Standalone development previews use browser storage.

Asking Rovo about a historical replay sends the numbered path and requirements. Investigating generated tests or creating an MCP reference stores a sanitized snapshot in Forge for one hour. Treat the reference as private. An authorized client with the reference can reconstruct the generated tests. Atlassian processes prompts and results. If an administrator enables external MCP access, a connected client can analyze supplied path data under its own privacy terms. Review client permissions before connecting. FlowProof has no separate developer-hosted backend or advertising service. Atlassian operates Jira, Forge, logging and Rovo.

## Control and contact

Contact your Jira administrator about permissions, removing Jira items or uninstalling FlowProof. Uninstallation is subject to Atlassian's Forge retention and recovery process. For access, correction, deletion or other privacy requests, contact [FlowProof support](https://github.com/couldbeharshith/flow-proof/issues). Issues are public. Request private follow-up without posting account IDs, site details, credentials or confidential material.

## Optional workflow monitoring

Each account can save one watch per installation. Forge retains the workflow and required status IDs, configuration fingerprints and a transition graph with hashed status identifiers and sanitized test parameters until replaced or stopped. No status names, source descriptions or issue histories are saved in a watch. When FlowProof opens or is visible, it checks the current configuration with the viewer's Jira permissions. The optional CI download contains those identifiers and fingerprints. Keep it private. The separate CLI reads a supplied workflow response or calls the configured Jira site using credentials supplied by the operator.

## Workflow version control

Jira administrators can opt into shared version history for a workflow. Each saved snapshot stores the Jira workflow configuration returned by Jira, including status and transition names, descriptions, properties and rule parameters. History also stores branch names, tags, commit messages, parent references, timestamps and a shortened account fingerprint. Do not version configurations containing secrets or put sensitive data in commit messages. History is shared within the Forge installation and requires Jira administration and current access to the workflow. Snapshots remain in Forge storage until removal of the app and the applicable Forge retention period. Deleting the source workflow does not erase its stored history. A restore creates a separate unassigned Jira workflow retained under Jira settings. No project or scheme is automatically reassigned.
