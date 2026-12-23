# Relay

Receives the messages sent from the game (F8), so that players do not need a GitHub account.

1. The game sends the picture, the text and the files to the relay.
2. The relay checks them and stores them in a **private** inbox repository, as an issue with the right category.
3. An admin decides on the Admin page of the game (or with a label in the inbox): **approve** makes it public, **merge** also puts it in the game once the automatic check has passed, closing refuses it.
4. Within a minute, the relay publishes it here: a bug report, or, if there are files, a suggestion with a trial link and a vote.

It also keeps the general discussion, reserves tasks for 3 days, gives the list shown on the Contribute page, and counts the votes given in the game: one per address, addresses are never written, only a salted code that is erased when the release closes.

Files can only replace files of the game folders. The build, the automations and the relay itself are out of reach; anything unknown goes to `suggestions/`. The game log is never published.

## Settings

Node 22, no dependencies: `node relay/server.mjs`, behind an HTTPS proxy that sets `X-Real-IP`.

| Variable | Meaning |
|---|---|
| `INBOX` | private repository, `owner/name` |
| `PUBLIC` | repository of the game, `owner/name` |
| `ADMINS` | GitHub names allowed to approve, separated by commas |
| `TOKEN_FILE` | file holding a fine-grained token limited to these two repositories: contents, issues and pull requests, read and write, and actions, read |
| `KEY_FILE` | file holding the admin key of the game (16 characters or more); without it the Admin page is closed |
| `CHAT_FILE` | where the discussion is kept; without it the discussion is closed |
| `VOTES_FILE` | where the votes are kept; without it there are no votes in the game |
| `PORT` | 8097 by default, local only |

Then put the public address in `relay.json` and rebuild the game. Tests: `node relay/test.mjs`.
