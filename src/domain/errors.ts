export type DomainErrorCode =
  | 'NOT_FOUND'
  | 'NOT_A_MEMBER'
  | 'NOT_A_PARTICIPANT'
  | 'NOT_YOUR_TURN'
  | 'FORBIDDEN'
  | 'BLOCKED'
  | 'INVALID_AMOUNT'
  | 'INSUFFICIENT_CREDITS'
  | 'ALREADY_GRANTED'
  | 'NOT_VERIFIED'
  | 'ALREADY_SETTLED'
  | 'NO_HOLD'
  | 'ALREADY_CONFIRMED'
  | 'INVALID_TRANSITION'
  | 'INVALID_TERMS'
  | 'INVALID_POST'
  | 'POST_NOT_OPEN'
  | 'CROSS_COMMUNITY'
  | 'ACTIVE_EXCHANGES'
  | 'ALREADY_DONE';

/** Thrown inside domain commands; converted to a `Result` by `runCommand` so nothing partial is committed. */
export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: DomainError };

export function fail(code: DomainErrorCode, message: string): never {
  throw new DomainError(code, message);
}

export function invariant(condition: unknown, code: DomainErrorCode, message: string): asserts condition {
  if (!condition) fail(code, message);
}
