import { hasEventEnded, formatEventDate, formatEventTime, groupCurrentEvents } from '../modules/eventTime.js';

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

describe('formatEventTime', () => {
  const time = (start, end) => formatEventTime({ eventDate: new Date(start), eventEndDate: end && new Date(end) });

  it('shows the time of an event on one day', () => {
    expect(time('2026-12-19T15:45', '2026-12-19T17:00')).toBe('15:45 \u2013 17:00');
    expect(time('2026-12-19T15:45')).toBe('15:45');
  });

  it('hides it for an event over several days', () => {
    expect(time('2026-12-27T21:17', '2027-01-31T12:00')).toBe('');
    expect(time('2026-12-27T10:00', '2026-12-28T09:00')).toBe('');
  });

  it('keeps it for an evening that ends after midnight', () => {
    expect(time('2026-12-31T20:00', '2027-01-01T01:00')).toBe('20:00 \u2013 01:00');
  });
});

describe('groupCurrentEvents', () => {
  const started = { eventDate: new Date(2026, 11, 20), eventEndDate: new Date(2026, 11, 30) };
  const later = { eventDate: new Date(2026, 11, 27, 18, 1) };

  it('separates events in progress from events to come', () => {
    expect(groupCurrentEvents([started, later], now)).toEqual([
      { heading: 'Ongoing Events', events: [started] },
      { heading: 'Upcoming Events', events: [later] },
    ]);
  });

  it('leaves out empty groups', () => {
    expect(groupCurrentEvents([later], now).map((group) => group.heading)).toEqual(['Upcoming Events']);
    expect(groupCurrentEvents([], now)).toEqual([]);
    expect(groupCurrentEvents(undefined, now)).toEqual([]);
  });
});
