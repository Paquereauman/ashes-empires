# Relay

Receives the messages sent from the game (F8), so that players do not need a GitHub account.

1. The game sends the picture, the text and the files to the relay.
2. The relay checks them and stores them in a **private** inbox repository, as an issue with the right category.
3. An admin adds the label **approve** to make it public, or closes the issue to refuse it.
4. Within a minute, the relay publishes it here: a bug report, or, if there are files, a suggestion with a trial link and a 5-day vote.

Files can only replace files of the game folders. The build, the automations and the relay itself are out of reach; anything unknown goes to `suggestions/`. The game log is never published.

## Settings

Node 22, no dependencies: `node relay/server.mjs`, behind an HTTPS proxy that sets `X-Real-IP`.

| Variable | Meaning |
|---|---|
| `INBOX` | private repository, `owner/name` |
| `PUBLIC` | repository of the game, `owner/name` |
| `ADMINS` | GitHub names allowed to approve, separated by commas |
| `TOKEN_FILE` | file holding a fine-grained token limited to these two repositories: contents, issues and pull requests, read and write |
| `PORT` | 8097 by default, local only |

Then put the public address in `relay.json` and rebuild the game. Tests: `node relay/test.mjs`.
