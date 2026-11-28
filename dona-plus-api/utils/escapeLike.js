// % e _ são curingas do LIKE: sem escapar, "%%" casaria com TUDO.
function escapeLike(text) {
  return String(text).replace(/[\\%_]/g, '\\$&')
}

module.exports = { escapeLike }
