# 2 · Vehicle exits

## Fee calculation

The fee is a pure rule of `src/domain`, from the entry instant, the exit instant, whether the ticket
is lost and `PARKING_TIMEZONE`:

1. A lost ticket costs €30, whatever the stay. The rest of the rules do not apply.
2. The stay is the time elapsed from the entry to the exit, to the second. A stay of up to 30
   minutes, 30:00 included, is free.
3. A longer stay is charged from the entry, the first 30 minutes included. It is split into
   consecutive hours of elapsed time counted from the entry instant; the last one, when shorter,
   counts as a full hour.
4. Each hour costs the rate in force at the local time it starts: €1 when it starts at or after
   22:00 and before 07:00, €2.50 otherwise.
5. The hours are grouped by the local calendar day on which they start. Each day costs the sum of
   its hours, €20 at most. The fee is the sum of the days.

Hours are of elapsed time, so on the days of a daylight saving change a calendar day holds 23 or 25
hour starts; only the time of day and the calendar day of each start use local time.

Reason: these answer the open questions of the issue in the simplest form the staff can explain to
a driver. Charging from minute 0 makes the 30 minutes a grace period, not a discount that would make
the 31st minute cheaper than expected. Taking the rate where an hour starts gives each hour one rate,
with no split hour and no prorating, so a part of an hour at night is €1 as at any other time.
Counting each calendar day separately is what "a cap of €20 per calendar day" says. A lost ticket is
"a fixed €30", so it does not depend on the stay, even when the stay would cost more.

## Money

Amounts are whole euro cents, as integers, in the domain, the database and the API. The interface
formats them.

Reason: €2.50 steps add up with no rounding error.

## Data model

A SQLite table `exits` holds one row per exit: an integer id, the id of its entry (unique, a foreign
key to `entries`), the exit instant in UTC as ISO 8601 text, whether the ticket was lost and the
amount charged in cents. The app creates it on start if it is missing. `entries` does not change.

Reason: a new table needs no change to the rows of `entries` that already exist, and the unique
entry id makes it impossible to charge one entry twice, also when two booths charge it at once.

## Vehicle inside

A plate is inside while it has an entry with no exit. This replaces "every entry is open" of
decision 1: a plate whose exit was charged can enter again, and gets a new entry.

## Exit time and the amount shown

Charging takes two steps: the staff look up the fee of a plate, then charge it. The server sets the
exit instant from its own clock when it charges, and calculates the fee again. The look-up stores
nothing.

The charge carries the amount the staff saw. If the fee at the moment of the charge is different,
because a new hour started in between, nothing is charged and the server answers with the new fee,
so the staff can tell the driver before charging again.

Reason: the staff must check the plate and tell the driver the amount before the exit is final, and
the driver must never be charged an amount the staff did not see. Taking the exit time from the
server keeps the fee out of the reach of the booth device clock, as decision 1 does for the entry.

## API

The plate is read as `POST /api/entries` reads it: normalized, then checked. Instants carry the
offset of `PARKING_TIMEZONE`, as `enteredAt` of decision 1.

`GET /api/exits/fee?plate=<as typed>&lostTicket=<true|false>`, where `lostTicket` is optional and
`false` when missing:

- `200` with `{ "plate": "<normalized>", "enteredAt": "<ISO 8601>", "exitAt": "<ISO 8601>",
  "lostTicket": <boolean>, "amountCents": <integer> }`, where `exitAt` is the current instant of
  the server.
- `400` with `{ "error": "invalid_plate" }` when the plate is not valid.
- `404` with `{ "error": "not_inside", "plate": "<normalized>" }` when the plate is not inside.

`POST /api/exits` with the JSON body
`{ "plate": "<as typed>", "lostTicket": <boolean>, "amountCents": <integer> }`, where `lostTicket`
is optional and `false` when missing:

- `201` with `{ "id": <number>, "plate", "enteredAt", "exitedAt", "lostTicket", "amountCents" }`,
  the exit as stored.
- `400` with `{ "error": "invalid_plate" }` when the plate is not valid, and
  `{ "error": "invalid_amount" }` when `amountCents` is missing or not a whole number of cents.
- `404` with `{ "error": "not_inside", "plate": "<normalized>" }` when the plate is not inside.
- `409` with `{ "error": "fee_changed", "fee": <the body of a 200 of the look-up> }` when the fee
  at this moment is not `amountCents`. Nothing is stored.

Reason: the interface talks to the server only over HTTP, and the acceptance scenarios of the fee
rules enter through the look-up, as `ARCHITECTURE.md` says.

## Clock of acceptance and QA

The fee depends on the time of day, so acceptance and QA must set the clock of the server. When the
variable `CLOCK_OVERRIDE_PATH` is set and the file it names exists, the server reads its current
instant from that file on each request: one ISO 8601 instant with offset, such as
`2026-12-05T12:00:00+01:00`, which stays fixed until the file changes. Otherwise it uses the system
clock. Entries and exits both take their instant from this clock.

`.env.example` does not set it; only the acceptance server (`playwright.config.ts`) and QA do, with
a path under `.tmp/`. Each scenario starts with no override file, so with the system clock.

Reason: a file set by whoever starts the server adds no HTTP surface that a browser could reach,
and a run that does not set the variable cannot have its clock moved.
