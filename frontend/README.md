# Frontend — TSUL Law Arena

React + TypeScript + Vite frontend.

## Requirements

- Node.js 20+
- npm

## Commands

```bash
npm ci
npm run dev
npm run lint
npm run build
npm run preview
```

## Application notes

- The admin panel and participant display use the same browser `localStorage`.
- Participant display URL: `?display=01`, `?display=02`, or `?display=03`.
- Language can be selected with `?lang=ru` or `?lang=uz`.
- The current app is a frontend prototype. Voting is not connected to a server and does not accept real participant votes.
- Do not change existing `law-arena-*-v2` storage keys without an explicit migration.
- The final-stage selection and confirmation are persisted in dedicated `law-arena-final-*-v2` keys.
