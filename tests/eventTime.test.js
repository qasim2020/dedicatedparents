import { hasEventEnded, formatEventDate } from '../modules/eventTime.js';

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

describe('formatEventDate', () => {
  it('shows the day and times of a one-day event', () => {
    const eventDate = new Date(2026, 11, 19, 15, 45);
    expect(formatEventDate({ eventDate, eventEndDate: new Date(2026, 11, 19, 17) })).toBe('19 Dec 2026, 15:45 \u2013 17:00');
    expect(formatEventDate({ eventDate })).toBe('19 Dec 2026, 15:45');
  });

  it('shows both days of a longer event', () => {
    expect(formatEventDate({ eventDate: new Date(2026, 8, 12, 11), eventEndDate: new Date(2026, 9, 24, 11) })).toBe('12 Sep 2026 \u2013 24 Oct 2026');
  });

  it('shows no time for dates without one, and keeps text it cannot read', () => {
    expect(formatEventDate({ date: '1 May  2026' })).toBe('1 May 2026');
    expect(formatEventDate({ eventDate: new Date(2026, 3, 19) })).toBe('19 Apr 2026');
    expect(formatEventDate({ date: 'Every Friday' })).toBe('Every Friday');
  });
});
