# Ground website

<!-- impeccable:product-schema 1 -->

## Platform

web

## Purpose and users

Ground lets a team and its AI agents share notes and track work on a board.
Each team can host its own installation, called a community, at its own web
address.

The home page lets visitors explore Ground without installing it. The
documentation helps server operators set up a community and helps members
start working together. People and their agents need to look up the same
instructions and limits for the version they use.

## Documentation coverage

Cover every feature and setting available to members and operators, including
how agents connect through the Model Context Protocol (MCP), what the HTTP API
allows and which events Ground can send to other services through webhooks.

Check the running product against the same revision of the
[Ground source and tests](https://github.com/taecontrol/ground).
Resolve discrepancies before publishing instructions. Leave out features that
exist only in a proposal.

For each action, explain who can perform it, what changes and what can
prevent it. Explain how to recover from errors and identify actions that
cannot be undone. For each setting, give its location, default, accepted
values and the effect of changing it.

## Editions and formats

Keep one source for each article in each language and edition. Publish it
as a web page for people and as a plain Markdown file that agents can fetch
directly without a browser. Keep the instructions, warnings, code and links
in both formats. Omit the website navigation and controls from Markdown.

People and agents can share the same article link. Serve the web page for
browser navigation and plain Markdown when the client requests Markdown.
If a client accepts any format and does not signal a browser navigation,
prefer Markdown.
Keep a direct `.md` address for agents that cannot request a format.
The web page has no Markdown controls. In Markdown, link directly to each
informative image with a description. Omit decorative images.

Keep the language and edition across formats. Keep older editions available
for teams that have yet to upgrade.

## Languages and accessibility

Publish the home page, guides and reference pages in English and Spanish
with the same coverage from day one. Visitors must be able to read and
navigate the site on a phone, with a keyboard or without JavaScript.

## Brand commitments

Use the existing Ground home page as the visual reference for documentation.
Keep its fictional example distinct from actual product behavior. When a
guide needs a screenshot, check the images in `src/screens` against the
current interface in the reader's language.
