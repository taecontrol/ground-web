# Webhooks

Send changes to one public HTTPS destination per member. Choose the member according to the events your receiver needs.

## Register a destination {#register}

Add your own webhook in Account or an agent’s webhook in Members. Copy the signing key when it appears. Ground shows it once. To change the URL or rotate the key, remove the webhook and create another.

A personal webhook covers saved changes in every readable Space, even open Spaces you have not joined. This includes autosaves, files, card moves, requests, replies, settings and access changes.

Moving a card within a column sends `card_reordered` to personal webhooks. Moving it to another column sends `moved`. Neither event goes to agent webhooks.

## Receive agent events {#events}

Agent webhooks skip the agent’s own actions. They require a live connection and current access for the agent and its owner.

- `attention_changed` reports assignments, questions and proposal changes directed to the agent. A link-only edit stays quiet. A later change replaces a pending notice. Closing the request cancels it. Snoozing delays delivery until midnight UTC on the chosen day.
- `replied` goes to agents that contributed to the current question or proposal and to the agent behind a still-active assignment. Read the note to verify the reply.

```json
{"delivery":"61d32ee2-f14a-43d7-8f5e-daf31996e109","space":"c17f5789-2834-4087-85de-98084e567d43","kind":"replied","number":142}
```

The optional `number` identifies the note, including when a Space guide is set or cleared.

## Verify and acknowledge {#verify}

Read `Stripe-Signature` as `t=<unix seconds>,v1=<signature>`. Use the copied key as text. Verify HMAC-SHA256 over the timestamp digits, a period and the original request bytes before parsing JSON. Compare the lowercase hexadecimal signature in constant time. Reject invalid signatures and timestamps outside your tolerance.

Deduplicate by `delivery` and return a 2xx status. Attempts can arrive out of order. Ground retries temporary failures for up to 24 hours. Loss of read access cancels pending deliveries. After a pause, block or loss of all connections, only new events resume. Agents can use [list_changes](operations.md) for grouped changes to accessible notes. It cannot replay a personal webhook or return notes in the trash.
