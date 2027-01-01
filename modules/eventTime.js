const toDate = (value) => {
    if (!value) return null;
    const parsed = value instanceof Date ? value : new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const parseEventDate = (event) => toDate(event?.eventDate || event?.date || event?.newDate);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatDay = (value) => {
    const date = toDate(value);
    return date ? `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}` : '';
};

const formatClock = (date) => [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');

// An evening that ends after midnight still counts as one day.
const LONGEST_EVENING = 12 * 60 * 60 * 1000;
const lastsSeveralDays = (start, end) => formatDay(end) !== formatDay(start) && end - start > LONGEST_EVENING;

// Start and end time, e.g. "15:45 \u2013 17:00". Empty for older events, whose dates hold no time,
// and for events over several days, where "21:17 \u2013 12:00" would mean nothing.
export const formatEventTime = (event) => {
    const start = toDate(event?.eventDate);
    if (!start || formatClock(start) === '00:00') return '';
    const end = toDate(event?.eventEndDate);
    if (end && lastsSeveralDays(start, end)) return '';
    return end && end > start ? `${formatClock(start)} \u2013 ${formatClock(end)}` : formatClock(start);
};

// One readable line: "19 Dec 2026, 15:45 \u2013 17:00", or "12 Sep 2026 \u2013 24 Oct 2026" for several days.
export const formatEventDate = (event) => {
    const day = formatDay(parseEventDate(event));
    if (!day) return String(event?.date || '');
    const start = parseEventDate(event);
    const end = toDate(event?.eventEndDate || event?.endDate);
    if (end && end > start && formatDay(end) !== day) return `${day} \u2013 ${formatDay(end)}`;
    return [day, formatEventTime(event)].filter(Boolean).join(', ');
};

// When an event is over: its end time, or the end of its day when no usable end time is set.
export const getEventEnd = (event) => {
    const start = parseEventDate(event);
    const end = toDate(event?.eventEndDate || event?.endDate);
    if (end && (!start || end >= start)) return end;
    if (!start) return null;
    const endOfDay = new Date(start);
    endOfDay.setHours(23, 59, 59, 999);
    return endOfDay;
};

export const hasEventEnded = (event, now = new Date()) => {
    const end = getEventEnd(event);
    return Boolean(end) && end < now;
};

// Splits events that are not over into the ones in progress and the ones still to come.
// A group without events is left out.
export const groupCurrentEvents = (events, now = new Date()) => {
    const hasStarted = (event) => parseEventDate(event) <= now;
    const list = events || [];
    return [
        { heading: 'Ongoing Events', events: list.filter(hasStarted) },
        { heading: 'Upcoming Events', events: list.filter((event) => !hasStarted(event)) },
    ].filter((group) => group.events.length);
};
