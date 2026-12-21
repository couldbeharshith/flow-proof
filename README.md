# FlowProof

**Version control and CI checks for Jira workflows.** Branch a workflow, test a proposed change and replay the first event where the outcome changes.

**[Install FlowProof and try the judge walkthrough →](INSTRUCTIONS.md)**

Can a hotfix go straight to Done without independent review? Try the shortcut on a branch. Workflow Time Travel shows what happens when an approval rule starts at the decision, then one event later. Save the failure as a regression check or replay the same case through Rovo and an external MCP client.

| Explore | What to inspect |
| --- | --- |
| [Workflow versions](src/versions.ts) | Transition edits, version differences, three-way merges and validation of separate Jira copies |
| [Workflow Time Travel](src/decision.ts) | The first changed event, failures that survive a late fix and the effect of each guard |
| [Forge integrations](manifest.yml) | Jira Custom UI, FlowProof Investigator, eight MCP tools and the protected Automation action |
| [CI commands](scripts) | Regression checks, workflow monitoring and comparisons across two revisions |
| [Tests](tests) | Reproducibility, access controls, concurrent requests and browser checks |

FlowProof separates generated scenarios from recorded Jira history. A passing simulation can still require manual checks of permissions, validators and triggers. Merging in FlowProof leaves the active Jira workflow unchanged.

[Privacy and data handling](PRIVACY.md) · [Source verification](INSTRUCTIONS.md#verify-the-source)
