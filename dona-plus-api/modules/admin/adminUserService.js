const bcrypt = require('bcryptjs')
const { Op } = require('sequelize')
const sequelize = require('../../config/database')
const User = require('../user/userModel')
const { escapeLike } = require('../../utils/escapeLike')
const { parsePagination } = require('../../utils/pagination')
const { httpError } = require('../../utils/httpError')

const toDTO = (u) => ({
  id: u.id,
  fullName: u.fullName,
  email: u.email,
  isAdmin: Boolean(u.isAdmin),
  isBlocked: Boolean(u.isBlocked),
  createdAt: u.createdAt
})

// Lista de usuários (nunca devolve senha). Filtros: search (nome/e-mail) e role=admin
async function list(query) {
  const { page, limit } = parsePagination(query)
  const where = {}

  const search = typeof query.search === 'string' ? query.search.trim() : ''
  if (search) {
    const like = `%${escapeLike(search)}%`
    where[Op.or] = [{ fullName: { [Op.like]: like } }, { email: { [Op.like]: like } }]
  }
  if (query.role === 'admin') where.isAdmin = true

  const { rows, count } = await User.findAndCountAll({
    where,
    attributes: ['id', 'fullName', 'email', 'isAdmin', 'isBlocked', 'createdAt'],
    order: [['isAdmin', 'DESC'], ['fullName', 'ASC']],
    limit,
    offset: (page - 1) * limit
  })

  return {
    items: rows.map(toDTO),
    pagination: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)), hasMore: page * limit < count }
  }
}

// Cria uma conta JÁ como administradora.
async function createAdmin({ fullName, email, password }) {
  const exists = await User.findOne({ where: { email } })
  if (exists) {
    throw httpError(
      exists.isAdmin
        ? 'Este e-mail já é de um administrador.'
        : 'Este e-mail já tem conta. Use "Tornar administrador" na lista de usuários.',
      409
    )
  }

  const user = await User.create({
    fullName,
    email,
    password: await bcrypt.hash(password, 10),
    isAdmin: true
  })

  return toDTO(user)
}

// Promove ou rebaixa. Regras de segurança:
//  - ninguém altera o PRÓPRIO acesso (evita se trancar para fora por engano);
//  - sempre sobra pelo menos um administrador.
async function setAdmin(actorId, targetId, makeAdmin) {
  if (actorId === targetId) {
    throw httpError('Você não pode alterar o seu próprio acesso de administrador.', 400)
  }

  return sequelize.transaction(async (t) => {
    const user = await User.findByPk(targetId, { transaction: t, lock: t.LOCK.UPDATE })
    if (!user) throw httpError('Usuário não encontrado.', 404)

    if (!makeAdmin && user.isAdmin) {
      const admins = await User.count({ where: { isAdmin: true, isBlocked: false }, transaction: t })
      if (admins <= 1) throw httpError('É preciso manter pelo menos um administrador.', 409)
    }

    if (makeAdmin && user.isBlocked) {
      throw httpError('Esta conta está bloqueada. Desbloqueie antes de torná-la administradora.', 409)
    }

    await user.update({ isAdmin: makeAdmin }, { transaction: t })
    return toDTO(user)
  })
}

module.exports = { list, createAdmin, setAdmin }
