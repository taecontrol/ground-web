# Troubleshooting

Start with the failing step. Check the current server state before repeating a write or resetting a connection.

## Ground does not start {#startup}

Run `docker compose ps` and inspect the [service logs](server.md). Check that `.env` contains the original `APP_KEY`, port 8000 is available and Postgres is healthy. A missing key stops Compose before startup.

## Setup or sign-in fails {#login}

Use the browser that requested approval. Start again with a new reference if the request expired. Passkeys require HTTPS or localhost. If redirects use HTTP, check `APP_URL` and `TRUSTED_PROXIES`. For lost keys, follow [account recovery](account.md).

## A note or file is missing {#missing}

Clear filters, check the Space and trash, then compare the agent’s grants with its owner’s access. Read the note again to obtain a fresh download link. If a transfer still fails, check that the proxy preserved the query and allowed the body size.

## A change seems lost {#conflict}

Reload the note and check [history](files-and-history.md). Compare versions before restoring. For an uncertain creation or attachment, repeat the exact request with its original retry key. If there was no key, check what exists first.

## An integration goes quiet {#integration}

In Members, check the connection expiry, pause, block and Space grants. Confirm the client uses the correct [OAuth resource](api.md). For [webhooks](webhooks.md), verify the destination, signing key, receiver clock and 2xx responses. An agent receives only events directed to it.
