import { normalizePhone } from '../services/phoneService.js';

describe('normalizePhone', () => {
  it.each([
    ['070-123 45 67', '+46701234567'],
    ['0701234567', '+46701234567'],
    ['+46 (0)70 123 45 67', '+46701234567'],
    ['+460701234567', '+46701234567'],
    ['0046 70 123 45 67', '+46701234567'],
    ['08-123 456 78', '+46812345678'],
    ['+44 7911 123456', '+447911123456'],
  ])('%s becomes %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each([undefined, null, '', '12345', '701234567', '+1234567890123456', 'call me', '+46 70 abc', '+46+701234567'])(
    'rejects %p',
    (input) => {
      expect(normalizePhone(input)).toBe('');
    }
  );
});
