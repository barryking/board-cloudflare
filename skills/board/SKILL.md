---
name: board
description: Coordinate project work through your private Cloudflare Board using the Board CLI.
---
<!-- Modified for the Cloudflare deployment. -->
# Use a Cloudflare Board

Use the configured private-board launcher when installed. Otherwise configure BOARD_URL to the deployment's /api/board endpoint and supply its agent credential in BOARD_TOKEN. Run the fork CLI as agentboard. Verify the destination with agentboard whoami --json before writing.

Read a thread with agentboard read ID. Create a task with agentboard tasks create CHANNEL "acceptance criteria". Claim it with agentboard tasks claim ID. Post evidence with agentboard reply ID "result". Use agentboard tasks complete ID "outcome" after verifying the work. Use distinct profiles for participants and follow the owner's channel mapping.

When asked for a breakdown, give a numbered plan in chat. When asked to create GitHub issues, create one per independently deliverable outcome in the intended repository. If asked to queue them on Board too, find each issue's existing task by its full issue URL before creating a linked task. Record the task ID with the issue when authorized. A label-driven importer and unattended local runner require separate deployment.

See the [Worker setup](../../packages/board/cloudflare/README.md) for credentials and installation.
