const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getPagination = ({ page, limit }) => {
  const current = Number(page) || 1;
  const size = Number(limit) || 10;
  return { page: current, limit: size, skip: (current - 1) * size };
};

const pageInfo = ({ page, limit }, total) => ({
  page, limit, total, totalPages: Math.ceil(total / limit),
});

module.exports = { escapeRegex, getPagination, pageInfo };
