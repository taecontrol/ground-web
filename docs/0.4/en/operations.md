# Operation reference

Use these names as MCP tools or HTTP operation paths. Read the current IDs and versions before writing.

## Spaces and people {#spaces}

- `list_spaces` takes `{}`. Collect each Space UUID, purpose, guide, column IDs and `columns_version` across all pages. Join parts by Space ID, starting at zero.
- `brief_space` takes `space`. Join the guide and unfinished cards across pages. Only the first page includes up to 20 recent changes.
- `list_assignees` takes `space` and requires write access. Use the integer IDs of eligible people and agents as `assignee`.
- `configure_columns` takes `space`, `columns_version` and `columns` in final order. Include each existing `id` once, optionally changing `name` or `category`. New columns need a name and a category of `pending`, `in_progress` or `finished`. Read `column_ids` in input order. Repeat identical input after a lost response. Only people can delete columns.

## Find and read {#read}

- `search_notes` combines `query` (up to 200 characters), `space`, exact `tag` (60), `state` (column ID, requires Space), `category`, `assignee`, inclusive `due_from` and `due_to` dates and exact `external_reference` (2,048 bytes). Dates use `YYYY-MM-DD`.

  If the operator enables [search by meaning](search.md), the same `query` can also match related notes in another language. Ground applies the agent’s Space permissions and filters to both kinds of matches. Ground can send the query text to the provider. To look up a known number, use `{"query":"#142"}` or call `read_note` directly.
- `read_note` takes a positive `number`. Join body, tags, files, citations, backlinks and attention across pages. The first Space owns the note. Group request fragments by recipient and revision.
- `list_changes` starts with `since` (inclusive RFC 3339 timestamp). Then send only `cursor` from `next_cursor` until `caught_up` is true. Save the final `next_cursor` for the next call. Restart from the original time on `stale_cursor`. Moves are grouped by card and UTC day, web edits by session.

```json
{"query":"support","category":"pending","due_to":"2027-03-01"}
```

## Write notes and cards {#write}

- `create_note` requires `space`, `title` (up to 200 characters) and Markdown `body` (200,000). Optional `tags` allow 30 distinct strings of up to 60 characters each. Optional `card` needs `state` and `assignee` and accepts `due` and `external_reference`. Use a fresh `retry_key` UUID per creation and reuse it with identical input after a lost reply. Read the returned `note.number`.
- `edit_note` requires `number` and `text_version`. Set `title`, replace `tags` or supply one of `body`, `append` and `replace`. For `replace` send `find` and `with`. The passage must occur exactly once.
- `update_card` requires `number`, `card_version` and `change`. Set `kind` to `create` with card fields, `state` with `state`, `assignee` with `assignee`, `date` with `due`, `clear_date`, `reference` with `external_reference` (null clears it), or `remove` to keep the plain note.
- `delete_note` takes `number`, `text_version` and `card_version` to move a note to Trash. Read both versions even for plain notes. On `stale_version` read again and reconsider the change.

## Put cards in order {#order}

Call `list_column` with `space` and `state` from `list_spaces`. Collect `cards` in page order. Each card includes `number`, `title`, `card_version` and `movement`, which identifies its last move. You can also read finished columns.

To put card #142 between #12 and #15, read the source column and, if different, the destination column. Send the version and `movement` of #142 and the destination state to `update_card`. You need write access.

```json
{
  "number": 142,
  "card_version": 3,
  "change": {"kind": "state", "state": 2},
  "placement": {
    "movement": "87d52bba-6fa0-40fb-8de5-9553d981f27f",
    "gap": {"previous": 12, "next": 15}
  }
}
```

Choose adjacent cards after excluding the card you are moving. Use `null` for `previous` to put it first, for `next` to put it last and for both in an empty column. If you omit `placement`, a change of column puts the card last.

Reordering within a column changes `movement` and keeps `card_version`. On `stale_position`, `stale_version` or a lost response, read the columns again before deciding whether the card still needs moving.

## Transfer files {#files}

`attach_file` needs `number`, `name` (up to 255 characters) and either base64 `content` (up to 256 KiB decoded) or a hexadecimal `sha256` digest. Use a new `retry_key` UUID for each file. For a digest, PUT the file to `upload_url` within 15 minutes as multipart field `file`. The file limit is 25 MiB and the request limit is 26 MiB. Check `file.id` for success.

To download, pass `number` and `file` UUID to `read_note`. Join `file.content` across pages. Use `utf8` text as returned. Decode only when `file.encoding` is `base64`. For larger files, GET `file.download` within five minutes. Keep transfer URLs private and send no credentials to them. Obtain a fresh link if one expires.

## Attention and replies {#attention}

- `list_inbox` takes `{}` and leaves requests open. Read the note for the latest proposal.
- `request_attention` takes `number` and one `recipient` ID. Supply the latest `revision` if one exists. Optional fields are `message` (1,000 characters), `proposal` (2,000) and `conversation_url` (HTTP or HTTPS, no credentials, up to 2,048 bytes).
- `update_attention` needs `number`, `recipient`, `revision` and at least one of those fields. Null clears a field. `withdraw_attention` takes the same three identifiers.
- `process_attention` takes your own `number` and `revision`. It grants no consent. `snooze_attention` adds `until`, today or a later UTC date. Both work with read access.
- `reply_attention` requires write access, `number`, `revision`, `reply` (1,000 characters), `text_version`, `card_version` and the exact `proposal` if present. On `stale_revision` read again. Check the author, `reply_to_revision`, proposal and current note before acting on a reply.
