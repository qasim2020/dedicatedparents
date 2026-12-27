import { toPlainText } from './shareText.js';

const EXCERPT_LENGTH = 151;

// Team texts are either HTML from the admin editor or older plain text with blank lines
// between paragraphs. Returns HTML for both.
export const toHtml = (text) => {
    const value = String(text || '').trim();
    if (!value || /<\/?[a-z][^>]*>/i.test(value)) return value;
    return value
        .split(/\n\s*\n/)
        .map((paragraph) => `<p>${paragraph.trim().replace(/\n/g, '<br>')}</p>`)
        .join('');
};

export const toExcerpt = (text) => {
    const plain = toPlainText(text);
    return plain.length > EXCERPT_LENGTH ? `${plain.slice(0, EXCERPT_LENGTH)}...` : plain;
};

// Width of a progress bar, always a number from 0 to 100.
export const toPercent = (value) => Math.min(100, Math.max(0, Number.parseFloat(value) || 0));
