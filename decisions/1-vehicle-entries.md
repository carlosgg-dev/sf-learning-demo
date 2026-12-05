# 1 · Vehicle entries

## Data model

A SQLite table `entries` holds one row per entry: an integer id, the normalized plate and the entry
instant in UTC as ISO 8601 text. The app creates it on start if it is missing.

Reason: each exit is charged from its entry, so the entry must outlive the page and the server.
Storing the instant in UTC keeps it unambiguous across the daylight saving change; the parking time
zone applies only when a time is shown or a fee is calculated.

## Vehicle inside

A plate is inside while it has an entry with no exit. Until the issue that charges exits adds the
exit, every entry is open. A plate inside cannot get a second entry.

Reason: the exit looks the vehicle up by its plate, and two open entries for one plate would make
the charge ambiguous.

## Plate

The plate is normalized before it is checked or stored: spaces and hyphens removed, letters in
upper case. After that it is valid when it has between 2 and 10 characters, each a letter A-Z or a
digit 0-9.

Reason: the staff type the same plate in different ways ("1234 abc", "1234-ABC"); one form makes
the "already inside" check and the later lookup at the exit reliable. Any country's plate fits in
letters and digits.

## Entry time

The server sets the entry instant from its own clock when it registers the entry; the staff do not
type it. The interface shows it as HH:MM in `PARKING_TIMEZONE`.

Reason: the fee depends on it, so it must not depend on the clock or time zone of the booth device,
nor on a typing mistake.

## API

`POST /api/entries` with the JSON body `{ "plate": "<as typed>" }`:

- `201` with `{ "id": <number>, "plate": "<normalized>", "enteredAt": "<ISO 8601>" }`, where
  `enteredAt` carries the offset of `PARKING_TIMEZONE`, such as `2026-12-05T10:15:00+01:00`, so the
  interface shows its local time without knowing the zone.
- `400` with `{ "error": "invalid_plate" }` when the plate is not valid.
- `409` with `{ "error": "already_inside", "plate": "<normalized>" }` when the plate is inside.

Reason: the interface talks to the server only over HTTP, and the screens of exits and of vehicles
inside will read the same entries.
