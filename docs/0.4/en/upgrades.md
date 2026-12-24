# Backups and upgrades

Keep the database, files and application key together when moving or updating a community.

## Before you start Ground 0.4.1 {#search}

Check `SEMANTIC_SEARCH_ENABLED` in `.env` before you upgrade. Search by meaning is off by default. If you already set it to `true` and configured a provider, Ground can start sending that provider the titles and text of existing and new notes in every Space, including members-only Spaces. The provider can also receive searches as people type and queries from agents.

To wait, set `SEMANTIC_SEARCH_ENABLED=false` before starting the new version. Keyword search still works. Tell members before you [enable search by meaning](configuration.md).

## Back up the installation {#backup}

Record the running Git revision and plan downtime. For the default Compose setup, stop Ground while leaving Postgres running. Use a new private directory for each backup.

```sh
umask 077
mkdir backup && docker compose stop ground &&
docker compose exec -T postgres pg_dump -U ground -Fc ground > backup/ground.dump &&
docker compose cp ground:/app/storage backup/storage &&
cp .env backup/.env &&
git rev-parse HEAD > backup/revision
```

If a step fails, check whether Ground stopped. Keep the original volumes and resolve the failure before updating. Restart the unchanged service with `docker compose start ground`. Protect the backup like the live database. Never run `docker compose down -v` on data you need.

## Test recovery {#restore}

Use an isolated copy at the recorded revision. In the copy’s `.env`, set `COMPOSE_PROJECT_NAME` to an unused name such as `ground-test` so Compose creates separate volumes. If you share a host, use a free port in the copy’s `compose.yaml`, for example `127.0.0.1:8001:8000`, and adjust `APP_URL`. Confirm the project name with `docker compose config | grep '^name:'` before starting any service.

Start only Postgres with `docker compose up -d postgres`. Before Ground starts and runs migrations, restore the dump with `pg_restore` into the empty Ground database. Restore the contents of `storage` to `/app/storage` with write access for the container user and restore the original key. Block outbound traffic from the test copy before starting Ground so it cannot send real webhooks. For a sign-in test, use the same protocol, host and port on an isolated network or use [recovery](account.md) on the test copy for its new address. Check notes and attachments before relying on the backup.

## Apply an update {#upgrade}

Read the [0.4.1 release notes](https://github.com/taecontrol/ground/releases/tag/v0.4.1) and compare the Compose file and environment settings. If you upgrade from a version before 0.4.0, also read the [0.4.0 release notes](https://github.com/taecontrol/ground/releases/tag/v0.4.0). Test the upgrade on an isolated copy first. Then run these commands in the original project directory with your existing `APP_KEY`.

Stop every instance of Ground that writes to the same database before upgrading. Versions before 0.4.0 cannot record changes to the board order. Keep them stopped during migration and restart them only after all instances are on the new version.

```sh
git fetch --tags &&
git switch --detach v0.4.1 &&
docker compose config | grep '^[[:space:]]*SEMANTIC_SEARCH_ENABLED:'
```

An exported shell variable overrides `.env`. If any command fails or the setting is missing, stop and check the configuration. To keep search by meaning off, confirm the output says `"false"`. If it says `"true"`, run `unset SEMANTIC_SEARCH_ENABLED`, set the value to `false` in `.env` and check again. Start Ground in the same terminal once you have confirmed the setting.

```sh
docker compose up --build -d &&
docker compose ps &&
docker compose logs --tail=80 ground
```

When you upgrade from a version before 0.4.0, Ground saves the order you saw in each column on startup. Compare the board before and after the upgrade. Check sign-in, a saved note, an attachment and an agent read. To roll back, restore the previous revision and its matching backup together. Restoring a backup loses changes made after it.
