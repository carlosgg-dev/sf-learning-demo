import type { FastifyInstance } from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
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

type FeeCalculator = ReturnType<typeof feeCalculator>;

export function registerExitRoutes(app: FastifyInstance, dependencies: RouteDependencies) {
  const fees = feeCalculator(dependencies);
  registerFeeRoute(app, fees);
  registerChargeRoute(app, fees, dependencies.db);
}

function registerFeeRoute(app: FastifyInstance, fees: FeeCalculator) {
  app.get<{ Querystring: FeeQuery }>('/api/exits/fee', (request, reply) => {
    const plate = readPlate(request.query.plate);
    if (!plate) {
      return reply.code(400).send({ error: 'invalid_plate' });
    }
    const fee = fees.feeOf(plate, request.query.lostTicket === 'true');
    if (!fee) {
      return reply.code(404).send({ error: 'not_inside', plate });
    }
    return fees.answer(fee);
  });
}

function registerChargeRoute(app: FastifyInstance, fees: FeeCalculator, db: DatabaseSync) {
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
    const fee = fees.feeOf(plate, lostTicket === true);
    if (!fee) {
      return reply.code(404).send({ error: 'not_inside', plate });
    }
    if (fee.amountCents !== amountCents) {
      return reply.code(409).send({ error: 'fee_changed', fee: fees.answer(fee) });
    }
    const { lastInsertRowid } = insertExit.run(
      fee.entryId,
      fee.exitAt.toString(),
      Number(fee.lostTicket),
      fee.amountCents,
    );
    const { exitAt: exitedAt, ...stored } = fees.answer(fee);
    return reply.code(201).send({ id: Number(lastInsertRowid), ...stored, exitedAt });
  });
}

function feeCalculator({ db, timezone, now }: RouteDependencies) {
  const findInside = vehicleInsideFinder(db);
  return {
    /** The fee of the plate at this instant, or undefined when it is not inside. */
    feeOf(plate: string, lostTicket: boolean): Fee | undefined {
      const inside = findInside(plate);
      if (!inside) {
        return undefined;
      }
      const stay = { enteredAt: inside.enteredAt, exitAt: now(), lostTicket };
      return { ...stay, entryId: inside.entryId, plate, amountCents: exitFeeCents(stay, timezone) };
    },
    answer({ plate, enteredAt, exitAt, lostTicket, amountCents }: Fee) {
      return {
        plate,
        enteredAt: localDateTime(enteredAt, timezone),
        exitAt: localDateTime(exitAt, timezone),
        lostTicket,
        amountCents,
      };
    },
  };
}
