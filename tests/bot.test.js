import { shouldAlert } from '../modules/bot.js';

describe('shouldAlert', () => {
  it('skips missing pages and rejected forms', () => {
    expect(shouldAlert({ status: 404, url: '/nope' })).toBe(false);
    expect(shouldAlert({ status: 400, url: '/members/signup' })).toBe(false);
  });

  it('sends a server error once, then again after ten minutes', () => {
    const start = Date.now();
    const error = { status: 500, url: '/events?page=1' };
    expect(shouldAlert(error, start)).toBe(true);
    expect(shouldAlert({ ...error, url: '/events?page=2' }, start + 1000)).toBe(false);
    expect(shouldAlert({ status: 500, url: '/team' }, start + 1000)).toBe(true);
    expect(shouldAlert(error, start + 10 * 60 * 1000)).toBe(true);
  });
});
