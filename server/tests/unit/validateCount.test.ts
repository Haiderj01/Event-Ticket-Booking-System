import type { Request, RequestHandler, Response } from 'express';

import {
  validateSeatCount,
  validateTicketCount,
} from '../../src/middleware/validateCount';

function run(middleware: RequestHandler, body?: unknown) {
  const req = { body } as Request;
  const next = jest.fn();

  middleware(req, {} as Response, next);

  return { next, req };
}

describe('validateTicketCount', () => {
  it('keeps only the tickets field when the body is valid', () => {
    const { next, req } = run(validateTicketCount, { tickets: 2, price: 0 });

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ tickets: 2 });
  });

  it('rejects a missing body with INVALID_TICKET_COUNT', () => {
    const { next } = run(validateTicketCount, undefined);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INVALID_TICKET_COUNT', httpStatus: 400 }),
    );
  });
});

describe('validateSeatCount', () => {
  it('keeps only the seats field when the body is valid', () => {
    const { next, req } = run(validateSeatCount, { seats: 50 });

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ seats: 50 });
  });

  it('rejects a fractional seat count with INVALID_SEAT_COUNT', () => {
    const { next } = run(validateSeatCount, { seats: 1.5 });

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INVALID_SEAT_COUNT',
        details: [
          { path: 'seats', message: 'Seats must be a whole number of at least 1' },
        ],
      }),
    );
  });
});
