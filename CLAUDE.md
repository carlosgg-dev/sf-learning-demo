# sf-learning-demo

Car park booth app: register entries and charge exits. See `ARCHITECTURE.md`.

## Install

```sh
npm ci
cp .env.example .env
```

## Run

```sh
npx vite build
node --env-file=.env src/server/main.ts
```

Variables already set in the environment win over `.env`, such as `PORT=4123`.

## Test

- Unit tests: `npx vitest run --project unit`
- Integration tests: `npx vitest run --project integration`
- Every gate: `./scripts/verify.sh`

## Test data

- Browsers of `acceptance`: `npx playwright install chromium` (add `--with-deps` on Linux).
- Synthetic dataset: `seed/synthetic.sql`, fictional data only. `src/server/seed.ts` replaces the
  database at `DATABASE_PATH` with a fresh copy of it. Each issue that changes a screen adds the
  rows that screen needs.
- Start the app on a given port with a fresh copy of the synthetic dataset:

  ```sh
  npx vite build
  node --env-file=.env src/server/seed.ts
  PORT=<port> node --env-file=.env src/server/main.ts
  ```

  The app answers on `http://127.0.0.1:<port>/api/health`. Stop it by killing only the process
  listening on that port.

## software-factory

- Product and structure: `ARCHITECTURE.md`. Configuration: `.software-factory/config.yml`.
- `.env.example` holds synthetic values only. Each worktree copies it to `.env`.
- Each worktree has its own database: `data/parking.db` inside the worktree (`DATABASE_PATH`),
  ignored by git.
- Files in `.software-factory/protected-files` change only through a pull request of the owner.

## Commits

These rules override any general commit rule of the user or the tools for this project.

Conventional Commits in English, with an optional scope. A commit written by an agent names it in
an `Agent:` trailer, and every commit names its issue in a `Refs:` trailer:

```sh
git -C "<worktree>" commit -m "<type>[(<scope>)]: <description>" \
  --trailer "Agent: <agent>" --trailer "Refs: #<issue>"
```

A commit without `Agent:` was made by a person. The git identity is the owner's for every commit.

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
The scope is a noun naming a part of the codebase. A breaking change adds `!` before the colon:
`<type>[(<scope>)]!: <description>`. Pull request titles follow the same format.
