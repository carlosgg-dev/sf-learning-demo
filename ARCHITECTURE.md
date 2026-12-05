# Architecture

## Product

A web app for the booth staff of a car park, on a computer or a tablet, to register entries and
charge exits. Today they calculate fees by hand with a printed table and make mistakes with the
night rate and the daily caps, which leads to complaints.

Fee rules:

- The first 30 minutes are free.
- After that, €2.50 per hour or part of an hour.
- Between 22:00 and 07:00, €1 per hour.
- A cap of €20 per calendar day.
- A lost ticket costs a fixed €30.

Expected screens, each delivered by its own issue: register an entry, charge an exit, and see the
vehicles inside.

Out of scope: card payments, subscribers, multiple floors, reservations, users and login.

Interface: Spanish only, one language. Plain admin-panel style, nothing decorative; blue as the
brand colour; direct, brief texts addressing the user as "tú"; high contrast and large text and
amounts, because of the glare in the booth.

## Stack

- TypeScript (strict) on Node 26. The server runs its TypeScript directly with Node's type stripping.
- Interface: React, built with Vite.
- API: Fastify, which serves the API under `/api` and the built interface on one port.
- Storage: SQLite through `node:sqlite`, in the file `DATABASE_PATH`.

## Structure

- `src/domain/`: pure business rules, such as the fee calculation. Depends on nothing else.
- `src/server/`: Fastify routes, SQLite access and configuration. May depend on `domain`.
- `src/web/`: React interface. Talks to the server only over HTTP; imports neither `server` nor
  `domain`.
- `features/`: Gherkin acceptance scenarios, in English.

## Decisions

- `PARKING_TIMEZONE` (`Europe/Madrid`) sets the time zone of calendar days and of the night rate,
  so the result does not depend on the machine running the app.
- Accessibility: WCAG 2.2 level AA, checked by the `accessibility` gate. The design system goes
  further on contrast (7:1 for text) because of the glare in the booth.
- Acceptance scenarios enter through the interface for the important user flows, and through the
  HTTP API for fee rules: they have many cases and stay fast below the interface.
