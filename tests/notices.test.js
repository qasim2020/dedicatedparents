import { isShowing } from '../modules/notices.js';

describe('isShowing', () => {
  const day = '2026-12-27';

  it('includes the first and last day', () => {
    expect(isShowing({ isActive: true, startDate: day, endDate: day }, day)).toBe(true);
    expect(isShowing({ isActive: true, startDate: '', endDate: '' }, day)).toBe(true);
  });

  it('hides notices that are off, ended or not started', () => {
    expect(isShowing({ isActive: false }, day)).toBe(false);
    expect(isShowing({ isActive: true, endDate: '2026-12-26' }, day)).toBe(false);
    expect(isShowing({ isActive: true, startDate: '2026-12-28' }, day)).toBe(false);
  });
});
