# 3 · Vehicles inside

## Which vehicles

The list holds every vehicle inside as decision 2 defines it: each entry with no exit, one per
plate. It is ordered by entry instant, the latest first; two entries at the same instant go in the
reverse order of their ids. The count is the number of vehicles in the list.

Reason: "inside" already has one meaning, which the entry and the exit screens use; the list must
agree with both. The latest entry first puts on top the vehicles the staff have just registered.

## API

`GET /api/vehicles-inside`:

- `200` with `{ "vehicles": [{ "plate": "<normalized>", "enteredAt": "<ISO 8601>" }, …] }`, in the
  order above, and `{ "vehicles": [] }` when no vehicle is inside. `enteredAt` carries the offset
  of `PARKING_TIMEZONE`, as in decision 1.

It returns the whole list, with no pagination and no filter.

Reason: the interface talks to the server only over HTTP. A car park on one floor holds at most a
few hundred vehicles, a size one answer and one screen carry without pagination.

## Filter by plate

The interface filters the list it read, with no new request. The text typed is normalized as a
plate (decision 1: spaces and hyphens removed, letters in upper case), and a vehicle matches when
its plate contains it anywhere. An empty filter shows every vehicle. The filter never changes the
count of vehicles inside, which stays the total.

Reason: the staff may know only part of a plate, such as the digits; matching any part finds it.
Filtering what the screen already holds answers at once while typing and keeps the API to one
read.

## Freshness

The screen reads the list each time it opens, including when the page is reloaded. It does not
refresh on its own while it stays open.

Reason: the staff open the list when they need it, after the entries and exits they have just made
at their booth. Refreshing on a timer would add requests and moving rows while the staff read them.
