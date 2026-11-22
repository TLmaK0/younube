// Every request ends either in data or in a REASON CODE the UI renders from the text table:
// a failure is never an empty screen (skill ui-texts-and-failures).
export type FailureReason =
  | 'bad_request'
  | 'not_found'
  | 'expired'
  | 'upstream'
  | 'unavailable'
  | 'bot_check'
  | 'network'
  | 'write'
  | 'playback'
  | 'no_transcript';

const known: FailureReason[] = [
  'bad_request',
  'not_found',
  'expired',
  'upstream',
  'unavailable',
  'bot_check',
  'write',
];

export class ApiFailure extends Error {
  constructor(readonly reason: FailureReason) {
    super(reason);
  }
}

export function reasonOf(err: unknown): FailureReason {
  return err instanceof ApiFailure ? err.reason : 'network';
}

async function reasonFrom(res: Response): Promise<FailureReason> {
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return known.includes(body.error as FailureReason) ? (body.error as FailureReason) : 'upstream';
}

async function respond(url: string, init?: RequestInit, fetcher: typeof fetch = fetch): Promise<Response> {
  const res = await fetcher(url, init).catch(() => {
    throw new ApiFailure('network');
  });
  if (!res.ok) throw new ApiFailure(await reasonFrom(res));
  return res;
}

export async function request<T>(url: string, init?: RequestInit, fetcher: typeof fetch = fetch): Promise<T> {
  return (await (await respond(url, init, fetcher)).json()) as T;
}

// A text body (WebVTT captions), with the same reason codes as `request`.
export async function requestText(url: string, fetcher: typeof fetch = fetch): Promise<string> {
  return (await respond(url, undefined, fetcher)).text();
}

export function query(params: Record<string, string | undefined>): string {
  const entries = Object.entries(params).filter((e): e is [string, string] => !!e[1]);
  return entries.length ? `?${new URLSearchParams(entries).toString()}` : '';
}
