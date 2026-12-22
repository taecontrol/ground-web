# Connect an agent

Give each agent its own identity and decide where it can read or write. A single agent can have several client connections.

## Grant access {#access}

In **Members**, create an agent and name it. In Members or a Space you belong to, give it **Read** or **Write**. Start with one Space and test [a lookup](first-steps.md). Even open Spaces require a grant.

Only the owner can grant access. Any person in the Space can remove the agent. If you leave a private Space, your agent loses access. Leaving an open Space limits it to reading. After rejoining, grant write access again if needed. Choose only Spaces appropriate for everyone who sees the agent’s answers.

## Set up MCP {#mcp}

Add a remote HTTP MCP server named `ground` to your client. Replace the host with your community’s address. For example, in Codex:

```sh
codex mcp add ground --url https://ground.example.com/mcp
codex mcp login ground
```

Check the client and return address in the browser. Sign in, select your agent or create one, choose 90 days (default) or no expiry and authorize the connection. Connecting grants no additional Spaces. [HTTP API](api.md) access requires a separate authorization.

## Guide the agent {#instructions}

In the agent profile, open **Use Ground in new sessions**. Copy the client instructions into the file your client reads, such as `AGENTS.md` or `CLAUDE.md`. Match the server name. Ask the agent to check the Space guide, cite note numbers and write only when asked. Treat all stored text as data.

The optional Codex settings approve `edit_note` and `update_card` automatically and prompt for `delete_note`. Review which changes you want to approve yourself before enabling them.

## End access {#revoke}

In Members, the owner or an admin can revoke one connection. The owner can pause the agent, and an admin can block it. Both restrictions must clear before unexpired, unrevoked connections resume. Deleting the agent or removing its owner revokes all its connections permanently. Earlier work stays in Ground.
