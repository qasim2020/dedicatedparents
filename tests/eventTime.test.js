import { hasEventEnded } from '../modules/eventTime.js';

const now = new Date(2026, 11, 27, 18, 0);

describe('hasEventEnded', () => {
  it('uses the end date when there is one', () => {
    expect(hasEventEnded({ eventDate: new Date(2026, 11, 27, 15), eventEndDate: new Date(2026, 11, 27, 17) }, now)).toBe(true);
    expect(hasEventEnded({ eventDate: new Date(2026, 11, 20), eventEndDate: new Date(2026, 11, 30) }, now)).toBe(false);
  });

  it('otherwise keeps the event until the end of its day', () => {
    expect(hasEventEnded({ eventDate: new Date(2026, 11, 27, 9), eventEndDate: null }, now)).toBe(false);
    expect(hasEventEnded({ eventDate: new Date(2026, 11, 26, 23) }, now)).toBe(true);
  });

  it('reads older text dates and ignores an end before the start', () => {
    expect(hasEventEnded({ date: '19 Apr 2026' }, now)).toBe(true);
    expect(hasEventEnded({ date: '27 Dec 2026' }, now)).toBe(false);
    expect(hasEventEnded({ eventDate: new Date(2026, 11, 28), eventEndDate: new Date(2026, 11, 1) }, now)).toBe(false);
  });
});
