const toDate = (value) => {
    if (!value) return null;
    const parsed = value instanceof Date ? value : new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const parseEventDate = (event) => toDate(event?.eventDate || event?.date || event?.newDate);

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
