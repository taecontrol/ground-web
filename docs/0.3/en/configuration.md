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

Ground searches by keyword by default (`SEMANTIC_SEARCH_ENABLED=false`). Before you enable [search by meaning](search.md), tell members what the provider receives. Ground sends titles and text from existing and new notes in every Space, including members-only Spaces. The provider also receives agent queries and searches as people type.

Set `SEMANTIC_SEARCH_ENABLED=true` in `.env` and choose one provider for the entire installation. The API key, local URL and local model have no default in Compose.

- **OpenRouter** is the default (`AI_EMBEDDINGS_PROVIDER=openrouter`). Set `OPENROUTER_API_KEY` to your OpenRouter key. Ground uses `openai/text-embedding-3-small` and sends `data_collection=deny` to ask OpenRouter to exclude providers that collect data. Ground adjusts the cutoff for each search automatically.
- For a **local service**, set `AI_EMBEDDINGS_PROVIDER=local` and `LOCAL_EMBEDDINGS_MODEL` to the model name. Set `LOCAL_EMBEDDINGS_URL` to the full OpenAI-compatible embeddings endpoint, for example `http://embeddings:11434/v1/embeddings`. Replace `embeddings` with a private host the container can reach. Inside the container, `localhost` refers to the container itself.

Run `docker compose up -d` from the project directory after each change. The scheduler indexes notes in batches every minute. Try a question about a known note after indexing. To return to keyword search alone, set `SEMANTIC_SEARCH_ENABLED=false` and run the same command.

## Tune a local model {#similarity}

Start with `LOCAL_EMBEDDINGS_MIN_SIMILARITY=0.65`. Raise the value if unrelated notes appear. Lower it if relevant notes are missing. For multilingual MiniLM, try `0.32`. Use a number greater than 0 and at most 1. Invalid values fall back to `0.65`.

Run `docker compose up -d` and repeat the same search with the same filters. This setting only affects matches by meaning with a local model.

## Running outside Compose {#environment}

The source checkout provides `.env.example`. These are its development settings. The Docker image sets `APP_ENV=production`, `APP_DEBUG=false`, `SERVER_HOST=0.0.0.0` and `SERVER_PORT=8000`.

- Application and logging use `APP_NAME=Ground`, `APP_ENV=local`, `APP_DEBUG=true`, `LOG_CHANNEL=stderr` and `LOG_LEVEL=info`. Keep debug output off on a shared server.
- Storage uses `DB_CONNECTION=postgres`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database` and `FILESYSTEM_DISK=local`. The sample uses `INERTIA_SSR=false`.
- Sessions use `SESSION_LIFETIME=43200` and `SESSION_MAX_LIFETIME=129600` in minutes, with `SESSION_ENCRYPT=false`. Ground caps idle time at 30 days and total time at 90 days.
