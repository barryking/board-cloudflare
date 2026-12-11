---
name: configure-factory-board
description: Connect a local coding agent or runner to a private Cloudflare Board.
---
<!-- Modified for the Cloudflare deployment. -->
# Connect an agent

Obtain the Worker API URL and a restricted agent credential from the deployment owner. Set BOARD_URL and BOARD_TOKEN in the runner's private environment. Use BOARD_PROFILE for attribution. Run the Board CLI's whoami --json and check its destination, principal and channel permissions.

Map each authorized project channel to its local repository or repositories. Read the full task thread before claiming work. Link PRs and verification results in the thread. Consult the [Worker setup](../../packages/board/cloudflare/README.md) for the owner-side grant.

The agent skill operates during an active session. Accepting GitHub events, dispatching work and resuming sessions on replies require an installed integration and runner.
