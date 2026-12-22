import paginate from '../modules/paginate.js';

const items = Array.from({ length: 19 }, (_, i) => i + 1);

describe('paginate', () => {
    it('covers every item exactly once across pages', () => {
        const all = [1, 2, 3, 4].flatMap((page) => paginate(items, page, 5).items);
        expect(all).toEqual(items);
    });

    it('sets prev and next at the edges', () => {
        expect(paginate(items, '1', 5).pagination).toMatchObject({ page: 1, prev: null, next: 2, totalPages: 4 });
        expect(paginate(items, '4', 5).pagination).toMatchObject({ page: 4, prev: 3, next: null });
    });

    it.each([[undefined, 1], ['abc', 1], ['0', 1], ['-3', 1], ['999', 4], [['2', '3'], 2]])('moves page %p to %p', (input, page) => {
        expect(paginate(items, input, 5).pagination.page).toBe(page);
    });

    it('has no pagination when everything fits on one page', () => {
        expect(paginate(items.slice(0, 5), 1, 5).pagination).toBeNull();
        expect(paginate([], 1, 5)).toEqual({ items: [], pagination: null });
    });
});
