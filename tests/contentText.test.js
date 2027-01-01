import { toHtml, toExcerpt } from '../modules/contentText.js';

describe('toHtml', () => {
  it('turns plain text into paragraphs and keeps HTML as it is', () => {
    expect(toHtml('One\ntwo\n\nThree&nbsp;')).toBe('<p>One<br>two</p><p>Three&nbsp;</p>');
    expect(toHtml('<p>One</p>')).toBe('<p>One</p>');
    expect(toHtml(undefined)).toBe('');
  });
});

describe('toExcerpt', () => {
  it('gives short plain text for missing, short and long values', () => {
    expect(toExcerpt(null)).toBe('');
    expect(toExcerpt('<p>Hello&nbsp;<b>there</b></p>')).toBe('Hello there');
    expect(toExcerpt('a'.repeat(200))).toBe(`${'a'.repeat(151)}...`);
  });
});
