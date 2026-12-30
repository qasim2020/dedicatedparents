import Blogs from '../models/blogs.js';
import Causes from '../models/causes.js';
import Events from '../models/events.js';
import Team from '../models/team.js';
import { toPlainText } from './shareText.js';

const toIsoDate = (value) => {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toISOString() : undefined;
};

const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`);

// Older posts start with their own title. The page already shows it as the main heading.
export const withoutRepeatedTitle = (html, title) => String(html || '').replace(
    /^\s*<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i,
    (heading, text) => (toPlainText(text).toLowerCase() === toPlainText(title).toLowerCase() ? '' : heading),
);

// Tells search engines who wrote a post and when. "<" is escaped so a text can't end the script tag.
export const articleData = (post, url) => JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: toPlainText(post.subtitle) || undefined,
    image: post.bannerImg || undefined,
    datePublished: toIsoDate(post.date) || toIsoDate(post.created_at),
    dateModified: toIsoDate(post.updatedAt),
    author: { '@type': post.author === 'Dedicated Parents' ? 'Organization' : 'Person', name: post.author || 'Dedicated Parents' },
    publisher: { '@type': 'Organization', name: 'Dedicated Parents', url: 'https://dedicatedparents.org' },
    mainEntityOfPage: url,
}).replace(/</g, '\\u003c');

export const buildSitemap = (baseUrl, entries) => [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(({ path, changed }) => {
        const date = toIsoDate(changed);
        return `<url><loc>${escapeXml(baseUrl + path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
    }),
    '</urlset>',
].join('\n');

const LISTS = ['/', '/events', '/team', '/causes', '/blogs', '/pages', '/contact-us'];

export const sitemapEntries = async () => {
    const find = (model, filter = {}) => model.find(filter, { slug: 1, visibility: 1, updatedAt: 1 }).lean();
    const [posts, events, causes, team] = await Promise.all([
        find(Blogs, { visibility: { $in: ['blog', 'page'] } }), find(Events), find(Causes), find(Team),
    ]);
    const toEntries = (docs, folder) => docs.filter((doc) => doc.slug).map((doc) => ({
        path: `/${folder || doc.visibility}/${encodeURIComponent(doc.slug)}`,
        changed: doc.updatedAt,
    }));
    return [
        ...LISTS.map((path) => ({ path })),
        ...toEntries(posts), ...toEntries(events, 'event'), ...toEntries(causes, 'cause'), ...toEntries(team, 'team-member'),
    ];
};
