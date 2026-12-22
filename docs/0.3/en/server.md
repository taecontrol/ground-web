# Run a server

Serve your community at a stable HTTPS address. Choose the domain before inviting people or registering passkeys.

## Route requests {#https}

Ground listens on HTTP inside the container. Compose publishes it on `127.0.0.1:8000`. Put a reverse proxy on the host, terminate HTTPS there and forward the original host and protocol. Set `APP_URL` to the public address and [trust the proxy](configuration.md) that Ground sees.

Preserve the full query string for `/uploads` and `/downloads` but exclude it from logs. Anyone with a temporary link can use it while valid. Allow upload requests up to 26 MiB and pass through PUT and POST bodies.

## Check the services {#services}

The Ground container runs migrations, the web server, the queue worker and the scheduler. Postgres runs separately. From the Compose directory, inspect status and recent messages.

```sh
docker compose ps
docker compose logs --tail=80 ground postgres
```

Use `docker compose stop` to pause the installation and `docker compose start` to restart it with the same configuration. After changing environment settings, use `docker compose up -d` instead.

## Work from source {#development}

For development, install the Rust and JavaScript toolchains, pnpm and a local Postgres. In a new checkout copy `.env.example` to `.env` and point `DATABASE_URL` to a dedicated development database.

```sh
cargo run -- key:generate
cargo run -- migrate
pnpm install
pnpm run dev
```

Keep development keys and data separate from the live server.
