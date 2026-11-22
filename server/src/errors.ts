// Every failure leaves the API as a REASON CODE the web translates (skill ui-texts-and-failures).
export type Reason = 'bad_request' | 'not_found' | 'expired' | 'upstream' | 'unavailable' | 'bot_check';

export class ApiError extends Error {
  constructor(
    readonly reason: Reason,
    readonly status: number,
  ) {
    super(reason);
  }
}

export const badRequest = (): ApiError => new ApiError('bad_request', 400);
export const expired = (): ApiError => new ApiError('expired', 410);
export const notFound = (): ApiError => new ApiError('not_found', 404);

export function toApiError(err: unknown): ApiError {
  return err instanceof ApiError ? err : new ApiError('upstream', 502);
}
