import { articleData, buildSitemap, withoutRepeatedTitle } from '../modules/seo.js';

it('removes a first heading that repeats the title, and only that one', () => {
  expect(withoutRepeatedTitle('<h2>My Post</h2><p>Hi</p>', 'My post')).toBe('<p>Hi</p>');
  expect(withoutRepeatedTitle('<h2>Other</h2><p>Hi</p>', 'My post')).toBe('<h2>Other</h2><p>Hi</p>');
  expect(withoutRepeatedTitle('<p>Hi</p>', 'My post')).toBe('<p>Hi</p>');
});

it('cannot be broken by a title with a script tag, and skips bad dates', () => {
  const text = articleData({ title: '</script><b>', date: 'soon', author: 'Aysha' }, 'https://x.test/blog/a');
  expect(text).not.toContain('<');
  expect(JSON.parse(text)).toMatchObject({ headline: '</script><b>', author: { '@type': 'Person', name: 'Aysha' } });
  expect(JSON.parse(text).datePublished).toBeUndefined();
});

it('builds a sitemap with escaped addresses', () => {
  const xml = buildSitemap('https://x.test', [{ path: '/a&b', changed: '2026-12-30' }, { path: '/', changed: 'bad' }]);
  expect(xml).toContain('<loc>https://x.test/a&#38;b</loc><lastmod>2026-12-30T00:00:00.000Z</lastmod>');
  expect(xml).toContain('<url><loc>https://x.test/</loc></url>');
});
