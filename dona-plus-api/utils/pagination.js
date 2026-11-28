const { PAGINATION } = require('../config/constants')

// Lê ?page= e ?limit= e devolve números seguros (texto, negativo ou ausente → padrão;
// limit tem teto para ?limit=100000 não trazer a tabela inteira).
function parsePagination(query = {}) {
  const page = Number.parseInt(query.page, 10)
  const limit = Number.parseInt(query.limit, 10)

  return {
    page: page >= 1 ? page : PAGINATION.DEFAULT_PAGE,
    limit: limit >= 1 ? Math.min(limit, PAGINATION.MAX_LIMIT) : PAGINATION.DEFAULT_LIMIT
  }
}

module.exports = { parsePagination }
