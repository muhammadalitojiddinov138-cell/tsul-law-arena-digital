# TSUL Law Arena — Voting API

A dependency-free Node.js API for shared, server-side voting. Requires Node.js 20+.

## Run locally

```bash
cd server
LAW_ARENA_ADMIN_TOKEN="replace-with-a-long-random-secret" npm start
```

The API listens on port 4174 by default. Data is written to `server/data/voting.json`; this directory is ignored by Git. Set `LAW_ARENA_DATA_FILE` to use a persistent volume in a hosted environment.

## API

- `GET /api/health` — health check.
- `POST /api/admin/sync` — admin-only import of team IDs, names, rooms and PINs. Requires `Authorization: Bearer <LAW_ARENA_ADMIN_TOKEN>`.
- `POST /api/admin/rooms/:roomId/open` — open a voting session and clear the previous session's votes.
- `POST /api/admin/rooms/:roomId/close` — close voting.
- `POST /api/admin/rooms/:roomId/results` — reveal results after voting is closed.
- `GET /api/rooms/:roomId/status` — public session status.
- `POST /api/rooms/:roomId/options` — validate a team PIN and return eligible candidates.
- `POST /api/rooms/:roomId/vote` — cast one vote for another team in the same room.

## Rules and safeguards

- Each team PIN belongs to one team and one room.
- A team may cast at most one vote per room session.
- Self-voting and votes for teams outside the room are rejected.
- Votes are accepted only while the session is open.
- PINs are stored as SHA-256 hashes, not plaintext.
- Results are hidden until the administrator closes voting and reveals them.
- Request bodies are limited to 16 KB. The admin token must be a long random secret and must never be committed to Git.

The combined local preview is for development and testing. It does not provide a persistent, publicly hosted API for an actual event; cross-device event voting requires hosting this API with persistent storage and setting LAW_ARENA_ADMIN_TOKEN securely.
