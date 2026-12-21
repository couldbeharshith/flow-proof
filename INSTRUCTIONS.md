# Evaluating FlowProof in Jira Cloud

Start with **[Workflow Time Travel](#try-workflow-time-travel)**. It works on an empty Jira site with one account. No repository checkout, API token, Rovo subscription or sample project is required for this check.

| To explore | What you need |
| --- | --- |
| [Install](#install) | A site admin and the private installation link supplied with the submission |
| [Test a hotfix branch](#test-a-hotfix-branch) | Administer Jira global permission and a disposable workflow |
| [Investigate with Rovo](#investigate-with-rovo) | Rovo Chat on the same site |
| [Replay through MCP](#replay-through-mcp) | Site or organization admin for setup and an OAuth-capable remote MCP client |
| [Review real work](#review-real-work) | A project with visible completed or linked work items |
| [Test a protected write](#test-a-protected-write) | A disposable project and two Jira users |
| [Run CI checks](#run-ci-checks) | Bun and a local checkout |

## Install

1. Sign in to a Jira Cloud test site as a site admin. For the full walkthrough, choose a [Forge demo site with Rovo](https://developer.atlassian.com/platform/forge/provision-a-demo-development-site/).
2. Open the **installation link in the private judging field**, choose **Get app**, select your site and confirm Jira as the destination. Review the permissions and install. If Atlassian says the app is already installed, continue below.
3. Refresh Jira. Select **Apps → FlowProof** and approve the Atlassian access prompt if requested. Each user signs in with their own account. The first screen is **Test a workflow change**.

If your site is missing, check which account is signed in on the installation page. Try a private window signed in only as the site admin. Check your organization's app restrictions if installation is blocked.

The installation uses the deployed Forge app. You do not need to register an app, deploy code or configure a backend. The workflows and saved runs in the video belong to a separate site.

## Try Workflow Time Travel

**Question to test:** Can a review rule stop a release if it starts one event after authorization?

1. In **Workflow tests**, leave the workflow source empty. Choose **Production deployments** under **Policy family**. Use risk threshold **70**, **1,000** tests and **5** maximum concurrent deliveries.
2. Enter `Orchid` under **Restricted terms** and `Orchid rollout begins Friday` under **Text to test for disclosure**. Use fictional text only. Select **Run 1,000 tests**.
3. On **Overview**, compare the unguarded baseline with the proposed guards. Open **Approval bypass** and select **First change**. Look for **Deployment authorized** on the original path and **Held for review** on the candidate path. Note the event number.
4. Select **Next** once and **Fork at event …**. The earlier authorization survives. Depending on the deliveries, a later duplicate may still be suppressed. The full suite tests the guards from event one, so its totals can improve while this case still fails.
5. Try [Rovo](#investigate-with-rovo) or [MCP](#replay-through-mcp) now to inspect the late fork. Then return to **Time Travel**, reset the fork, step back to the authorization and fork there. The candidate should hold the release for review.
6. Reset the fork. With all three guards enabled, select **Add regression check**. On Overview turn **Require independent approval** off, then on. The saved check should regress and recover. Use **Download checks** to [repeat this in CI](#run-ci-checks).

These tests save results in FlowProof without creating issues or changing Jira workflows. Seeds, event numbers and counts vary. **Duplicate tickets** shows repeated deliveries. In **Security Center**, change the allowed audience and choose **Apply to simulation** to compare exposure.

## Test a hotfix branch

Use an inactive company-managed workflow with global statuses. For a clean comparison, start with a single route through a required stage.

1. In Jira settings, open **Work items → Workflows**. Use a disposable workflow or add one with **To Do → In Progress → Done**. Make To Do the initial status, add the two [directed transitions](https://support.atlassian.com/jira-cloud-administration/docs/create-workflow-transitions/) and remove any all-status shortcut to Done on this test workflow. Save without assigning it. **Open → In Progress → Resolved** also works. Substitute your site's status names below.
2. In FlowProof open **Versions → Browse**, select the workflow and choose **Open history**. For a new history select **Save baseline**, enter a message and choose **Commit Jira version**. Set **Review stage** to In Progress.
3. Choose **Branch**, enter a unique name such as `hotfix` and select **Create branch**. Under **Edit transitions → Add transition**, set From to To Do, To to Done and name it **Fast track**. Enter a commit message and choose **Commit change**. The comparison should flag a new bypass.
4. Select **Test this version** and confirm the approval stage. Skip the optional Automation export. Select **Create a task** and **Copy the description to another audience** as modeled effects. Choose **Test these paths** and repeat the deployment test above. Imported paths can show **Unverified** because a simulated guard cannot verify live Jira permissions or triggers.
5. Return to **Versions**, select the branch tip, edit Fast track to go to In Progress and commit. Inspect the removed bypass and retest. Choose **Review merge**, resolve any conflicts, update the preview if prompted and **Merge into main**. History should show both parents. This updates the shared FlowProof history only.

**Optional Jira write:** Select **Restore in Jira**, enter a unique name and choose **Create Jira copy**. Verify the separate, unassigned workflow in Jira settings. External rules or triggers can prevent copying. Leave active workflow schemes untouched. A 403 in Versions usually warrants checking the Administer Jira permission.

## Investigate with Rovo

1. From a failing case, choose **Rovo Investigator → Open Rovo Chat**. FlowProof opens **FlowProof Investigator** with a prepared request. Send it if it has not already started.
2. Compare the first answer with the selected trace. For a late fork, check which failure occurred before the fork and whether any later event changed. The answer should report the suite totals separately. After changing the fork, reopen Chat from Investigator to capture the new selection.
3. For a semantic review, open **Security Center**, enter a fictional example and expand **Get a second opinion from Rovo**. **Send fictional text for semantic review** shares the example with Chat. Review the rewrite yourself before marking anything restricted. The agent cannot apply changes.

If Chat does not open, check for **Ask Rovo** in Jira. If present, use **Create MCP run reference** and ask FlowProof Investigator in Chat to investigate that run ID. If missing, check **AI and Rovo → Access** in [Atlassian Administration](https://admin.atlassian.com/) and [Rovo availability](https://support.atlassian.com/organization-administration/docs/troubleshoot-atlassian-intelligence/). The evidence panel and external MCP path work independently of the Chat interface.

## Replay through MCP

1. In [Atlassian Administration](https://admin.atlassian.com/), choose **Apps → Sites → your site → Connected apps → FlowProof**. In the app details under **Tools**, choose **Expose tools to MCP-compatible apps → Enable tools → Enable**. This setting is off by default per installation. If individual switches are available, enable **Replay a failure**.
2. Add the following remote HTTP endpoint in an OAuth-capable MCP client. For example, with Claude Code installed, run the command below, start Claude Code, open `/mcp`, select `flowproof` and authenticate. Choose the same Jira site in the browser. Review the consent screen. Atlassian may request Read, Write and Search. The eight FlowProof MCP tools are read-only.

   ```sh
   claude mcp add --transport http flowproof https://mcp.atlassian.com/forge/3b82d5ff-e82e-4d9a-9f26-228c8a9f12c6
   ```

3. In the selected case open **Rovo Investigator → Create MCP run reference**. Keep the reference private. It expires after one hour. Generate another after changing the case or fork.
4. Ask the client to list tools and call `replay-scenario` with `{"runId":"YOUR_REFERENCE"}`. Replace the placeholder. Compare the returned seed, scenario, first difference and event titles with Time Travel. A null first difference means the two traces match.
5. If the tool is missing, check the site and exposure settings, then reconnect. Restore **Disable tools → Disable** afterward if you enabled it for this evaluation.

[Atlassian MCP setup](https://developer.atlassian.com/platform/forge/build-a-hello-world-rovo-mcp/) · [All eight tool definitions](manifest.yml)

## Review real work

- **Review history:** Enter a project key, choose **Read completed work** and select a required stage. Compare a second stage and replay a path. **Ask Rovo about this path** shares numbered stages. The review covers up to ten visible recent completions. Visiting a stage does not prove approval.
- **Work item:** Enter a visible issue key and select **Inspect → Find dependencies**. Use a linked item or parent with children. Teamwork Graph uses the viewer's permissions without an extra connector. **Trace disclosure** checks visible links for possible exposure. A link alone does not prove copying.

## Test a protected write

This optional test creates a **real Jira Task**. Use a disposable project with the Task type, Browse Projects and Create Issues permissions, and a second user able to complete work.

1. Create an unrestricted item. Add the label `flowproof-ready` and assign it to someone other than its reporter. Have that assignee move it to Done. Leave the reporter, assignee, labels, summary and description unchanged during and after completion.
2. In **Work item**, enter its key and select **Inspect**. Confirm independent completion. Select **Create protected follow-up → Confirm Jira creation**. Inspect **Check history and reconcile**. A confirmed repeat should reference the same Task. An uncertain write stays locked for inspection.
3. To try **Jira Automation**, use another eligible source. In project settings open **Automation → Create flow → Create from scratch → Manual trigger from work item → Next**. Add **Action → Create protected follow-up**. Select **Connect** if prompted, then **Use triggering work item**. Verify `{{issue.key}}` and select **Next**. Check the flow actor's permissions, enable the flow and note its name. On the completed item expand **Automation** and select that flow once. Check the audit log and FlowProof history. Disable the flow afterward.

## Verify the source

For local verification install [Bun](https://bun.sh/), Node.js 24 and Google Chrome for the UI checks. Run from the repository root.

```sh
bun install --frozen-lockfile
bun test
bun run build
bun run test:ui
```

The local browser tests use Chrome. The installed Jira app is required to exercise live integrations.

## Run CI checks

Keep exports and credentials outside Git. With dependencies installed, substitute the path to the downloaded regression file.

```sh
bun run check:workflow /path/to/flowproof-checks.json 6
bun run check:workflow /path/to/flowproof-checks.json 7
```

Mask 6 enables deduplication and redaction. Mask 7 adds independent approval. For the first exercise, expect a regression with 6 and recovery with 7. Exit 1 means regression, 2 means unresolved checks or invalid input, and 0 means a modeled pass.

**Optional live monitoring:** Import a current Jira workflow directly in **Workflow paths**, choose the review stage and test the paths. Choose **Watch this workflow → Check now**. Under **Manage**, download the CI baseline. Store `JIRA_SITE` (HTTPS site origin without a trailing slash), `JIRA_EMAIL` (authorized admin email) and `JIRA_TOKEN` (that account's API token) in the CI secret store. Run `bun run check:jira /path/to/flowproof-watch.json`. Exit 1 blocks release, 2 requires manual verification and 3 means the check could not complete. Remove the test watch via **Manage → Stop watching → Confirm removal**.
