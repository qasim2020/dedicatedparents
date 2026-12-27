const MAX_LENGTH = 200;
const ENTITIES = { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', '#39': "'", rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201c', rdquo: '\u201d', ndash: '\u2013', mdash: '\u2014' };

export const toPlainText = (html) => String(html || '')
    .replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(a|b|strong|em|i|u|span)(\s[^>]*)?>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#39|[a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim();

// Turns texts (which may be HTML) into one plain line, cut at a whole word.
const shareText = (parts) => {
    const text = parts.map(toPlainText).filter(Boolean).join(' \u00b7 ');
    if (text.length <= MAX_LENGTH) return text;
    return `${text.slice(0, MAX_LENGTH).replace(/\s+\S*$/, '')}\u2026`;
};

export default shareText;
