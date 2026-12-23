# Installation

Run Ground on your computer with Docker Compose and create the first admin account.

## Requirements {#requirements}

- Docker with Docker Compose
- Git
- OpenSSL

Compose includes PostgreSQL 18. For a shared installation, choose the [public address](server.md) before you register a passkey.

## Download Ground {#download}

To try [card ordering](notes-and-boards.md#order), clone the development branch in a separate directory. The code on `main` can change before the next beta. For the published beta, follow the [0.3 installation guide](https://ground.taecontrol.com/docs/0.3/installation).

```sh
git clone --branch main https://github.com/taecontrol/ground.git ground-preview
cd ground-preview
```

With the default Compose settings, this copy starts with no notes and needs port 8000 free. If Ground already uses that port, try the preview on another computer.

## Start the services {#start}

In a fresh checkout, generate a cookie encryption key. Keep the same key across restarts. If `.env` already exists, check its [settings](configuration.md) before continuing.

```sh
test -e .env || echo "APP_KEY=base64:$(openssl rand -base64 32)" > .env
docker compose up --build -d
docker compose ps
```

Wait for Postgres to be healthy and Ground to be running. Ground applies migrations on startup.

## Create the first account {#account}

For a local test, open [localhost:8000](http://localhost:8000). On a shared server, open the HTTPS address in `APP_URL`. Choose **Get started**. Leave the tab open. You have one hour to approve the request. In the project directory, replace `7KQ-M4P` with the reference in your browser and approve it.

```sh
docker compose exec ground ground setup:approve 7KQ-M4P
```

Only the browser that requested the code can finish setup. Return to that tab, name your community, enter your name and email, and create a passkey. You are the first admin.

The operator can read all stored data, including private Spaces. Share that with your team before you [invite anyone](members.md).

Search by meaning is off by default. Before you [choose a provider and enable it](configuration.md), review which notes and queries that provider will receive.
