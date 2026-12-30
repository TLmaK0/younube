// The player asked with a visitor id YouTube issued (#103), never without one.
const OK = { playabilityStatus: { status: 'OK' } };
const BOT = { playabilityStatus: { status: 'LOGIN_REQUIRED', reason: 'Inicia sesión para confirmar que no eres un bot' } };
const AGE = { playabilityStatus: { status: 'LOGIN_REQUIRED', reason: 'Inicia sesión para confirmar tu edad' } };

let withVisitor: typeof import('../src/visitor').withVisitor;
let isBotCheck: typeof import('../src/visitor').isBotCheck;
let warn: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetModules(); // the id in use is the module's
  ({ withVisitor, isBotCheck } = require('../src/visitor'));
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  jest.useRealTimers();
});

const settle = async <T>(p: Promise<T>) => {
  const seen = p.then(value => ({ value }), error => ({ error }));
  await jest.advanceTimersByTimeAsync(60000);
  return seen as Promise<{ value?: T; error?: Error }>;
};

test('one id serves every video', async () => {
  const ask = jest.fn().mockResolvedValue('a');
  const player = jest.fn().mockResolvedValue(OK);
  await settle(Promise.all([withVisitor(ask, player), withVisitor(ask, player)]));
  await settle(withVisitor(ask, player));
  expect(ask).toHaveBeenCalledTimes(1);
  expect(player.mock.calls).toEqual([['a'], ['a'], ['a']]);
});

test('a failed or silent request for the id is made again, and logged', async () => {
  const ask = jest.fn().mockRejectedValueOnce(new Error('HTTP 503')).mockReturnValueOnce(new Promise(() => {})).mockResolvedValue('a');
  const player = jest.fn().mockResolvedValue(OK);
  expect(await settle(withVisitor(ask, player))).toEqual({ value: OK });
  expect(player.mock.calls).toEqual([['a']]);
  expect(warn.mock.calls.map(c => c.join(' '))).toEqual(['visitor id 1/3: HTTP 503', 'visitor id 2/3: no answer in 8000 ms']);
});

test('no id: the player is not asked, and the next video asks for one again', async () => {
  const ask = jest.fn().mockRejectedValue(new Error('offline'));
  const player = jest.fn().mockResolvedValue(OK);
  expect((await settle(withVisitor(ask, player))).error?.message).toBe('offline');
  expect(ask).toHaveBeenCalledTimes(3);
  expect(player).not.toHaveBeenCalled();
  ask.mockResolvedValue('b');
  expect(await settle(withVisitor(ask, player))).toEqual({ value: OK });
});

test('a refused id is replaced once, by the same new one for every video', async () => {
  const ask = jest.fn().mockResolvedValueOnce('old').mockResolvedValue('new');
  const player = jest.fn(async (v: string) => (v === 'old' ? BOT : OK));
  const r = await settle(Promise.all([withVisitor(ask, player), withVisitor(ask, player)]));
  expect(r).toEqual({ value: [OK, OK] });
  expect(ask).toHaveBeenCalledTimes(2);
});

test('refused and no new id: the first answer, never a request without an id', async () => {
  const ask = jest.fn().mockResolvedValueOnce('old').mockRejectedValue(new Error('offline'));
  const player = jest.fn().mockResolvedValue(BOT);
  expect(await settle(withVisitor(ask, player))).toEqual({ value: BOT });
  expect(player.mock.calls).toEqual([['old']]);
});

test("the bot check is told from an age-restricted video, in both languages", () => {
  expect(isBotCheck(BOT)).toBe(true);
  expect(isBotCheck({ playabilityStatus: { status: 'LOGIN_REQUIRED', reason: 'Sign in to confirm you’re not a bot' } })).toBe(true);
  expect(isBotCheck(AGE)).toBe(false);
  expect(isBotCheck(OK)).toBe(false);
});
