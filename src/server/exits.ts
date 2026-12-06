import type { FastifyInstance } from 'fastify';
import { exitFeeCents } from '../domain/fee.ts';
import { localDateTime } from './clock.ts';
import type { RouteDependencies } from './dependencies.ts';
import { readPlate } from './plate-input.ts';
import { vehicleInsideFinder } from './vehicles-inside.ts';

interface FeeQuery {
  readonly plate?: unknown;
  readonly lostTicket?: unknown;
}

interface ExitBody {
  readonly plate?: unknown;
  readonly lostTicket?: unknown;
  readonly amountCents?: unknown;
}

interface Fee {
  readonly entryId: number;
  readonly plate: string;
  readonly enteredAt: Temporal.Instant;
  readonly exitAt: Temporal.Instant;
  readonly lostTicket: boolean;
  readonly amountCents: number;
}

type FeeOf = (plate: string, lostTicket: boolean) => Fee | undefined;

export function registerExitRoutes(app: FastifyInstance, dependencies: RouteDependencies) {
  const feeOf = feeCalculator(dependencies);
  registerFeeRoute(app, feeOf, dependencies.timezone);
  registerChargeRoute(app, feeOf, dependencies);
}

function registerFeeRoute(app: FastifyInstance, feeOf: FeeOf, timezone: string) {
  app.get<{ Querystring: FeeQuery }>('/api/exits/fee', (request, reply) => {
    const plate = readPlate(request.query.plate);
    if (!plate) {
      return reply.code(400).send({ error: 'invalid_plate' });
    }
    const fee = feeOf(plate, request.query.lostTicket === 'true');
    if (!fee) {
      return reply.code(404).send({ error: 'not_inside', plate });
    }
    return feeAnswer(fee, timezone);
  });
}

function registerChargeRoute(
  app: FastifyInstance,
  feeOf: FeeOf,
  { db, timezone }: RouteDependencies,
) {
  const insertExit = db.prepare(
    'INSERT INTO exits (entry_id, exited_at, lost_ticket, amount_cents) VALUES (?, ?, ?, ?)',
  );

  app.post<{ Body: ExitBody | null }>('/api/exits', (request, reply) => {
    const { plate: typed, lostTicket, amountCents } = request.body ?? {};
    const plate = readPlate(typed);
    if (!plate) {
      return reply.code(400).send({ error: 'invalid_plate' });
    }
    if (!Number.isInteger(amountCents)) {
      return reply.code(400).send({ error: 'invalid_amount' });
    }
    const fee = feeOf(plate, lostTicket === true);
    if (!fee) {
      return reply.code(404).send({ error: 'not_inside', plate });
    }
    if (fee.amountCents !== amountCents) {
      return reply.code(409).send({ error: 'fee_changed', fee: feeAnswer(fee, timezone) });
    }
    const { lastInsertRowid } = insertExit.run(
      fee.entryId,
      fee.exitAt.toString(),
      Number(fee.lostTicket),
      fee.amountCents,
    );
    const { exitAt: exitedAt, ...stored } = feeAnswer(fee, timezone);
    return reply.code(201).send({ id: Number(lastInsertRowid), ...stored, exitedAt });
  });
}

/** The fee as the API answers it, with its instants in the local time of the car park. */
function feeAnswer({ plate, enteredAt, exitAt, lostTicket, amountCents }: Fee, timezone: string) {
  return {
    plate,
    enteredAt: localDateTime(enteredAt, timezone),
    exitAt: localDateTime(exitAt, timezone),
    lostTicket,
    amountCents,
  };
}

/** The fee of a plate at this instant, or undefined when it is not inside. */
function feeCalculator({ db, timezone, now }: RouteDependencies): FeeOf {
  const findInside = vehicleInsideFinder(db);
  return (plate, lostTicket) => {
    const inside = findInside(plate);
    if (!inside) {
      return undefined;
    }
    const stay = { enteredAt: inside.enteredAt, exitAt: now(), lostTicket };
    return { ...stay, entryId: inside.entryId, plate, amountCents: exitFeeCents(stay, timezone) };
  };
}
