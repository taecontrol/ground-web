# Backups and upgrades

Keep the database, files and application key together when moving or updating a community.

## Before you start the preview {#search}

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

If you took the backup to try the preview, restart the live beta with `docker compose start ground` after the backup succeeds. Run the remaining steps only on the test copy.

## Test recovery {#restore}

Use an isolated copy at the recorded revision. In the copy’s `.env`, set `COMPOSE_PROJECT_NAME` to an unused name such as `ground-test` so Compose creates separate volumes. If you share a host, use a free port in the copy’s `compose.yaml`, for example `127.0.0.1:8001:8000`, and adjust `APP_URL`. Confirm the project name with `docker compose config | grep '^name:'` before starting any service.

Start only Postgres with `docker compose up -d postgres`. Before Ground starts and runs migrations, restore the dump with `pg_restore` into the empty Ground database. Restore the contents of `storage` to `/app/storage` with write access for the container user and restore the original key. Block outbound traffic from the test copy before starting Ground so it cannot send real webhooks. For a sign-in test, use the same protocol, host and port on an isolated network or use [recovery](account.md) on the test copy for its new address. Check notes and attachments before relying on the backup.

## Apply an update {#upgrade}

Try the preview on an isolated copy of your backup. Keep the live installation on the [published beta](https://ground.taecontrol.com/docs/0.3/upgrades). Stop all copies of Ground that write to the test database before migration. Older versions cannot keep the board order up to date. In the test copy, compare the Compose file and settings before starting Ground.

```sh
git fetch origin main &&
git switch --detach FETCH_HEAD &&
docker compose config | grep '^[[:space:]]*SEMANTIC_SEARCH_ENABLED:'
```

An exported shell variable overrides `.env`. If any command fails or the setting is missing, stop and check the configuration. To keep search by meaning off, confirm the output says `"false"`. If it says `"true"`, run `unset SEMANTIC_SEARCH_ENABLED`, set the value to `false` in `.env` and check again. Start Ground in the same terminal once you have confirmed the setting.

```sh
docker compose up --build -d &&
docker compose ps &&
docker compose logs --tail=80 ground
```

On startup, Ground saves the order you saw in each column. Compare the board before and after the upgrade. Check sign-in, a saved note, an attachment and an agent read. If the old code cannot read the migrated schema, roll back with a matching backup and revision. Restoring a backup loses changes made after it.
