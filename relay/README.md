# Relay

Receives the messages sent from the game (F8), so that players do not need a GitHub account.

1. The game sends the picture, the text and the files to the relay.
2. The relay checks them and stores them in a **private** inbox repository, as an issue with the right category.
3. An admin decides on the Admin page of the game (or with a label in the inbox): **approve** makes it public, **merge** also puts it in the game once the automatic check has passed, closing refuses it.
4. Within a minute, the relay publishes it here: a bug report, or, if there are files, a suggestion with a trial link and a vote.

It also keeps the general discussion and the comments on each task or release, reserves tasks for 3 days and remembers who took them, keeps small JPEG avatars, gives the list shown on the Contribute page (with sub-menu, priority and holder), and counts the votes given in the game: one per address, addresses are never written, only a salted code that is erased when the release closes.

Reports may carry a sub-menu (`sub:<name>` label), a priority (`p1` to `p3`, changed by an admin) and an avatar id; the public ticket or suggestion keeps the avatar and author markers on the lines after the report marker. Avatars are JPEG only, without EXIF, 20 kB at most, 3000 files; an erased picture leaves an empty file and cannot be sent again. Only an admin hides a message or an image.

Files can only replace files of the game folders. The build, the automations and the relay itself are out of reach; anything unknown goes to `suggestions/`. The game log is never published.

Players with an account (email, unique nickname, password hashed with scrypt, sessions of 90 days) can open topics, reply to them and publish voice packs (WAV 24 kHz mono 16-bit, 0.2 to 4.5 seconds, 90 lines per pack, 3 packs per account) under their own nickname and licence CC BY-SA 3.0. Votes are one per account; accounts, topics and voice packs stay next to `CHAT_FILE` (`.accounts`, `.topics`, `.voices/`, `.voices.json`). Emails are only shown to their owner and to the admin, never in public lists or logs; an admin can block an account or give a one-time reset code. Signup, login, topics, replies and voice uploads are rate limited; without `CHAT_FILE` these orders answer 503.

## Settings

Node 22, no dependencies: `node relay/server.mjs`, behind an HTTPS proxy that sets `X-Real-IP`.

| Variable | Meaning |
|---|---|
| `INBOX` | private repository, `owner/name` |
| `PUBLIC` | repository of the game, `owner/name` |
| `ADMINS` | GitHub names allowed to approve, separated by commas |
| `TOKEN_FILE` | file holding a fine-grained token limited to these two repositories: contents, issues and pull requests, read and write, and actions, read |
| `KEY_FILE` | file holding the admin key of the game (16 characters or more); without it the Admin page is closed |
| `CHAT_FILE` | where the discussion is kept; comments go in `.notes`, avatars in `.faces`, accounts in `.accounts`, topics in `.topics` and voice packs in `.voices/` with `.voices.json`; without it the discussion, pictures and accounts are closed |
| `VOTES_FILE` | where the votes are kept; without it there are no votes in the game |
| `PORT` | 8097 by default, local only |

Then put the public address in `relay.json` and rebuild the game. Tests: `node relay/test.mjs`.
