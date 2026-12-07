# PRISM AI Discord Notifications

This repository workflow sends branded Discord embeds for pushes to `Main`, published releases, issue activity, and pull-request activity.

## Required repository secret

Before merging the workflow, a repository administrator must add an Actions secret named `DISCORD_WEBHOOK_URL` under:

**Settings → Secrets and variables → Actions → New repository secret**

Use the existing `#github-updates` webhook URL. Keep the URL private. Do not put it in this file, in a commit, or in an issue.

If this secret is not configured, the workflow stops with a clear error and no notification is sent.

## Events

- Commits pushed to `Main`
- Releases published
- Issues opened, edited, closed, or reopened
- Pull requests opened, reopened, closed, or marked ready for review

The workflow uses the Python standard library and does not need third-party packages or repository write permission. Discord mentions are disabled in outgoing embeds.

## Test

After the secret is saved and the pull request is merged, publish a test release or open a test issue to confirm delivery in `#github-updates`. No real purchase or production release is required for a basic issue-event test.

## Security

The webhook URL is read from the encrypted GitHub Actions secret at runtime. It is never stored in the workflow file or printed by the script.