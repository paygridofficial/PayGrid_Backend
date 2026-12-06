export const buildPagination = (query: { page: number; limit: number; offset?: number }, total: number) => {
  const offset = typeof query.offset === "number" ? query.offset : (query.page - 1) * query.limit;

  return {
    page: Math.floor(offset / query.limit) + 1,
    limit: query.limit,
    offset,
    total,
    totalPages: Math.ceil(total / query.limit),
    hasNextPage: offset + query.limit < total,
    hasPreviousPage: offset > 0,
  };
};