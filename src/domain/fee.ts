export interface Stay {
  readonly enteredAt: Temporal.Instant;
  readonly exitAt: Temporal.Instant;
  readonly lostTicket: boolean;
}

const LOST_TICKET_CENTS = 3000;
const FREE_STAY_SECONDS = 30 * 60;
const HOUR_SECONDS = 60 * 60;
const DAY_RATE_CENTS = 250;
const NIGHT_RATE_CENTS = 100;
const NIGHT_STARTS_AT_HOUR = 22;
const NIGHT_ENDS_AT_HOUR = 7;
const DAILY_CAP_CENTS = 2000;

/** The fee of a stay in euro cents, by the rate table of decision 2 in the given time zone. */
export function exitFeeCents({ enteredAt, exitAt, lostTicket }: Stay, timezone: string): number {
  if (lostTicket) {
    return LOST_TICKET_CENTS;
  }
  const seconds = Math.floor(enteredAt.until(exitAt).total('seconds'));
  if (seconds <= FREE_STAY_SECONDS) {
    return 0;
  }
  const centsByDay = new Map<string, number>();
  const hours = Math.ceil(seconds / HOUR_SECONDS);
  for (let hour = 0; hour < hours; hour++) {
    const start = enteredAt.add({ hours: hour }).toZonedDateTimeISO(timezone);
    const day = start.toPlainDate().toString();
    centsByDay.set(day, (centsByDay.get(day) ?? 0) + hourRateCents(start.hour));
  }
  return [...centsByDay.values()].reduce(
    (total, cents) => total + Math.min(cents, DAILY_CAP_CENTS),
    0,
  );
}

function hourRateCents(startHour: number): number {
  return startHour >= NIGHT_STARTS_AT_HOUR || startHour < NIGHT_ENDS_AT_HOUR
    ? NIGHT_RATE_CENTS
    : DAY_RATE_CENTS;
}
