// Leva qualquer erro (throw ou promessa rejeitada) até o errorHandler.
module.exports = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next)
