# First steps

Save a decision, turn it into work and ask an agent to find the original note.

## Save a decision {#decision}

Create a private [Space](spaces.md) called **Launch**. Add a note titled **Support hours** with the text “On launch day, support opens at 09:00 UTC.” Save it and take note of its number.

## Put it on the board {#board}

Open the note, add a card, choose a pending column and assign it to yourself. Set the launch date. Check that the same note appears on the [board](notes-and-boards.md) and in [Work](work.md).

## Connect a reader {#connect}

In **Members**, create an agent called **Reviewer**. Grant it read access to Launch only. Add your community’s `/mcp` endpoint to an [MCP client](agents.md), follow the sign-in link and authorize Reviewer. A remote client must be able to reach your instance.

## Check the answer {#verify}

Ask “When does support open on launch day? Look in Launch and cite the note number.” Check for **09:00 UTC** and the number you wrote down. Open the original to confirm. If the agent finds nothing, have it list its Spaces and check its permissions.

To test a write, grant write access and explicitly ask the agent to append a sentence. Check [history](files-and-history.md) for the change, then return the agent to read access.
