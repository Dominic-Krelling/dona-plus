const { verifyToken } = require('../config/jwt')
const User = require('../modules/user/userModel')

function unauthorized(res, message) {
  return res.status(401).json({ success: false, message, errors: [] })
}

// Autenticação (quem é você?). O token só prova que foi emitido; quem manda é o BANCO:
// conta apagada, bloqueada ou rebaixada deixa de valer na hora.
async function isAuthenticated(req, res, next) {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    return unauthorized(res, 'Faça login para continuar.')
  }

  let decoded
  try {
    decoded = verifyToken(header.split(' ')[1])
  } catch (err) {
    return unauthorized(res, 'Sessão inválida ou expirada. Entre novamente.')
  }

  try {
    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'fullName', 'email', 'isAdmin', 'isBlocked']
    })

    if (!user) return unauthorized(res, 'Usuário não encontrado. Entre novamente.')

    if (user.isBlocked) {
      return unauthorized(res, 'Sua conta foi bloqueada. Entre em contato com o atendimento.')
    }

    req.user = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      isAdmin: Boolean(user.isAdmin)
    }

    return next()
  } catch (err) {
    return next(err)
  }
}

// Autorização (você pode?). Sempre DEPOIS do isAuthenticated.
function isAdmin(req, res, next) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Acesso restrito a administradores.',
      errors: []
    })
  }

  return next()
}

// Rotas públicas que mostram algo a mais para quem está logado (ex.: coração do favorito).
// Token ruim vira visitante, sem erro.
function optionalAuth(req, res, next) {
  req.user = null

  const header = req.headers.authorization

  if (header && header.startsWith('Bearer ')) {
    try {
      const decoded = verifyToken(header.slice(7))
      req.user = { id: decoded.id }
    } catch (err) {
      req.user = null
    }
  }

  next()
}

module.exports = { isAuthenticated, isAdmin, optionalAuth }
