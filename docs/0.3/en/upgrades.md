# Backups and upgrades

Keep the database, files and application key together when moving or updating a community.

## Before you start Ground 0.3.0 {#search}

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

Use an isolated installation at the recorded revision with empty volumes. Start only Postgres with `docker compose up -d postgres`. Before Ground starts and runs migrations, restore the dump with `pg_restore` into the empty Ground database. Restore the contents of `storage` to `/app/storage` with write access for the container user and restore the original key. Keep outbound integrations isolated. For a sign-in test, preserve the same origin in isolation or use [recovery](account.md) on the test copy for its new address. Check notes and attachments before relying on the backup.

## Apply an update {#upgrade}

Read the [0.3.0 release notes](https://github.com/taecontrol/ground/releases/tag/v0.3.0) and compare the Compose file and environment settings. Test the upgrade on an isolated copy first. Then run these commands in the original project directory with your existing `APP_KEY`.

```sh
git fetch --tags
git switch --detach v0.3.0
docker compose up --build -d
docker compose ps
docker compose logs --tail=80 ground
```

Ground applies the search index migration on startup. Check sign-in, a saved note, an attachment and an agent read. If the old code cannot read the migrated schema, roll back with a matching backup and revision. Restoring a backup loses changes made after it.
