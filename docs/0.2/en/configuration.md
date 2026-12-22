# Configuration

Compose reads .env in the project directory. Only variables mapped under environment reach the container.

## Address and key {#application}

- `APP_KEY` is required. Generate it once during [installation](installation.md) and keep a protected copy.
- `APP_URL` defaults to `http://localhost:8000`. Set it to the exact address people use, including HTTPS and any nonstandard port.

## Trusted proxy {#trusted-proxy}

`TRUSTED_PROXIES` defaults to empty. List the IP addresses or CIDR networks of the proxies that connect to Ground, separated by commas. Use `*` only if nothing else can reach the application.

```dotenv
APP_URL=https://ground.example.com
TRUSTED_PROXIES=10.0.0.4,10.0.1.0/24
```

Replace the example values, configure [HTTPS](server.md) and run `docker compose up -d` to apply changes.

## Database and storage {#storage}

Compose sets `DATABASE_URL=postgres://ground:ground@postgres/ground` on the internal network. To use a separate database, change the service definition and its dependency on `postgres`. Preserve both the database and `/app/storage`. Changing the connection does not move existing data.

## Search settings {#embeddings}

This beta searches by keyword. Leave `SEMANTIC_SEARCH_ENABLED=false`. The Compose file also passes `AI_EMBEDDINGS_PROVIDER` (default `openrouter`), `OPENROUTER_API_KEY`, `LOCAL_EMBEDDINGS_URL` and `LOCAL_EMBEDDINGS_MODEL` (empty by default). The `openrouter` provider expects an API key and requests `data_collection=deny`. The `local` provider expects a local embeddings endpoint and model name. Neither provider is connected to note search in this revision.

## Running outside Compose {#environment}

The source checkout provides `.env.example`. These are its development settings. The Docker image sets `APP_ENV=production`, `APP_DEBUG=false`, `SERVER_HOST=0.0.0.0` and `SERVER_PORT=8000`.

- Application and logging use `APP_NAME=Ground`, `APP_ENV=local`, `APP_DEBUG=true`, `LOG_CHANNEL=stderr` and `LOG_LEVEL=info`. Keep debug output off on a shared server.
- Storage uses `DB_CONNECTION=postgres`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database` and `FILESYSTEM_DISK=local`. The sample uses `INERTIA_SSR=false`.
- Sessions use `SESSION_LIFETIME=43200` and `SESSION_MAX_LIFETIME=129600` in minutes, with `SESSION_ENCRYPT=false`. Ground caps idle time at 30 days and total time at 90 days.
