import Notices from '../models/notices.js';

const DEFAULT_LINK_TEXT = 'Click here';

// The day in Sweden, e.g. "2026-12-31". The admin uses the same time zone.
const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(now);

// Both days are included. Days are text like "2026-12-31", so they compare in order.
export const isShowing = (notice, day = today()) => Boolean(notice.isActive)
    && (!notice.startDate || notice.startDate <= day)
    && (!notice.endDate || notice.endDate >= day);

// What the homepage banner shows: the admin's notices, then the upcoming events.
export const getBannerItems = async (events) => {
    const notices = await Notices.find({ isActive: true }).sort({ sortOrder: -1, _id: -1 }).lean();
    return [
        ...notices.filter((notice) => isShowing(notice)).map(({ text, link, linkText }) => ({
            text,
            link,
            linkText: linkText || DEFAULT_LINK_TEXT,
            isExternal: /^https?:\/\//i.test(link || ''),
        })),
        ...events.map(({ title, slug, dateText }) => ({
            text: [title, dateText].filter(Boolean).join(', '),
            link: `/event/${slug}`,
            linkText: DEFAULT_LINK_TEXT,
        })),
    ];
};
