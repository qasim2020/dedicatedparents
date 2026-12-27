import shareText from '../modules/shareText.js';

describe('shareText', () => {
  it('joins the texts that are present and strips HTML', () => {
    expect(shareText(['19-12-2026', undefined, '', '<p>Laser&nbsp;tag</p><p>&amp; <b>fun</b>, too</p>'])).toBe('19-12-2026 \u00b7 Laser tag & fun, too');
  });

  it('is empty when there is no text, so the default description is used', () => {
    expect(shareText([null, '<p> </p>'])).toBe('');
  });

  it('cuts long text at a whole word', () => {
    const text = shareText(['word '.repeat(100)]);
    expect(text.length).toBeLessThanOrEqual(201);
    expect(text.endsWith('word\u2026')).toBe(true);
  });
});
