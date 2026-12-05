# sf-learning-demo

A web app for the booth staff of a car park to register entries and charge exits, on a computer or
a tablet. It applies the fee rules (free first 30 minutes, hourly rate, night rate, daily cap and
lost ticket) so nobody has to calculate them by hand. The interface is in Spanish.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the product, the stack and the structure.

## Requirements

- Node 26
- Chromium for the acceptance tests, installed by Playwright

## Install

```sh
npm ci
cp .env.example .env
npx playwright install chromium   # add --with-deps on Linux
```

`.env` sets the port, the SQLite file (`data/parking.db`) and the time zone of the fee rules
(`PARKING_TIMEZONE`). `.env.example` holds synthetic values only.

## Run

```sh
npx vite build
node --env-file=.env src/server/seed.ts   # optional: fresh database with the synthetic dataset
node --env-file=.env src/server/main.ts
```

The app and its API (`/api`) answer on `http://127.0.0.1:<PORT>`.

## Test

```sh
./scripts/verify.sh           # every quality gate
./scripts/verify.sh --final   # mutation testing of the whole project
```

Each tool can also run on its own, such as `npx vitest run --project unit`.

## Software factory

This project is set up for the software-factory plugin of Claude Code, which takes each issue
through spec, build and review with agents. The project does not depend on it: everything above
works without the factory.

- `.software-factory/`: configuration of the factory, the list of files that only the owner
  changes, and the retrospectives.
- `scripts/verify.sh`: the quality gates (format, lint, types, complexity, size, design tokens,
  unit, integration, coverage, mutation, acceptance and accessibility tests). Agents, CI and people
  run the same script.
- `.github/workflows/ci.yml`: runs `scripts/verify.sh` on every pull request and on `main`.
- `design/`: the design system. Open `design/system.html` in a browser; the app takes its values
  from `design/tokens.css`.
