# HTTP API and MCP

Use the same 20 operations through HTTP or an MCP client. Authorize each connection separately for the resource it will call.

## Authorize a client {#oauth}

1. Discover `/.well-known/oauth-protected-resource/api` or `/.well-known/oauth-protected-resource/mcp` on your Ground server. Read `/.well-known/oauth-authorization-server` for endpoint metadata.
2. Use the HTTPS URL of a client metadata document as `client_id` or register with `POST /oauth/register` using JSON with a `redirect_uris` array. Redirects require HTTPS except for HTTP loopback addresses. Only loopback can vary the port.
3. Start the authorization code flow at `/oauth/authorize` with PKCE (`S256`), `response_type=code`, your client ID, redirect URI, state and the full `resource` URL ending in `/api` or `/mcp`. Omit scope. Verify the response state and issuer.
4. Exchange the code at `POST /oauth/token` as `application/x-www-form-urlencoded` with `grant_type=authorization_code`, `code`, `code_verifier`, `client_id`, `redirect_uri` and the same `resource`. Omit client secrets and authorization headers during this exchange. Use the access token as a Bearer header. The code expires in two minutes. If the exchange response is lost, authorize again. Reusing a redeemed code revokes the credential. There is no refresh token. Reauthorize when the connection expires.

## Call an operation {#request}

With your API token available as `GROUND_TOKEN`, verify the agent and credential IDs with `GET /api`. Send an arguments object to `POST /api/{operation}`. Replace the example host.

```sh
base=https://ground.example.com
curl -fsS -H "Authorization: Bearer $GROUND_TOKEN" "$base/api"
curl -fsS -H "Authorization: Bearer $GROUND_TOKEN" \
  -H 'Content-Type: application/json' -d '{}' "$base/api/list_spaces"
```

For MCP, use `POST /mcp`. After initialization, `tools/list` returns the current schemas. Use `tools/call` with `name` and `arguments`. Read `structuredContent` and check `isError`.

## Interpret results {#results}

Check the HTTP status first. An authorization failure may have no body. For an operation result, check `error`. It is null on success. The envelope includes `community`, `notice`, `spaces` and `next_cursor`. Treat stored values as member data. Coverage is limited to the agent's access.

For paginated reads, repeat your arguments with `cursor` set to `next_cursor` until null. Join fragments in order. On `stale_cursor` discard partial pages and restart. [list_changes](operations.md) uses its own checkpoint.

## Handle errors {#errors}

- **401** means the credential cannot authorize this call. Check the resource and connection. **403** with `read_only` requires write access. A 403 can also indicate `agent_suspended` or an Origin header that differs from the server address.
- **404** with `not_found` can also mean the item is inaccessible.
- **409** signals a conflict. Read the current versions, request or reference before changing anything. On `stale_position`, read the order again with [list_column](operations.md#order) before moving the card. For `retry_key_conflict` check the original input. For `ambiguous_passage` or `passage_not_found` choose a unique match.
- **410** means an upload expired. **413** means the request is too large. **422** includes invalid arguments. Check `error.code`, `field` and `retryable` where provided.
- On **429**, wait before retrying. Registration allows 20 requests per minute and token exchange allows 60.
