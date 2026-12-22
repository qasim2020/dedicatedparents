// Slices a list for one page. Missing, invalid or out-of-range page numbers are
// moved to the nearest valid page.
const paginate = (items, requestedPage, perPage) => {
    const totalPages = Math.max(1, Math.ceil(items.length / perPage));
    const parsed = Number.parseInt(requestedPage, 10) || 1;
    const page = Math.min(Math.max(parsed, 1), totalPages);

    return {
        items: items.slice((page - 1) * perPage, page * perPage),
        pagination: totalPages > 1 ? {
            page,
            totalPages,
            prev: page > 1 ? page - 1 : null,
            next: page < totalPages ? page + 1 : null,
            pages: Array.from({ length: totalPages }, (_, i) => ({ number: i + 1, current: i + 1 === page })),
        } : null,
    };
};

export default paginate;
