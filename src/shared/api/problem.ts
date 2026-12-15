import type { Problem } from '../types/api';

export class ProblemError extends Error {
  public readonly problem: Problem;
  public readonly requestId?: string;
  public readonly retryAfterSec?: number;

  constructor(problem: Problem, requestId?: string, retryAfterSec?: number) {
    super(problem.title);
    this.name = 'ProblemError';
    this.problem = problem;
    this.requestId = requestId ?? problem.request_id;
    this.retryAfterSec = retryAfterSec;
  }

  get status(): number {
    return this.problem.status;
  }

  fieldErrors(): Record<string, string> {
    return Object.fromEntries((this.problem.errors ?? []).map((e) => [e.field, e.message]));
  }
}

export function isProblemError(err: unknown): err is ProblemError {
  return err instanceof ProblemError;
}
