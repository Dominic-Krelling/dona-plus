const fs = require('fs')
const path = require('path')
const Banner = require('./bannerModel')
const { httpError } = require('../../utils/httpError')
const { UPLOAD_ROOT } = require('../admin/uploadImage')

const MAX_ACTIVE_HINT = 8
const bool = (v) => v === true || v === 'true' || v === '1' || v === 1

const toDTO = (b) => ({
  id: b.id,
  kicker: b.kicker,
  title: b.title,
  highlight: b.highlight,
  text: b.text,
  buttonText: b.buttonText,
  linkUrl: b.linkUrl,
  image: b.image,
  position: b.position,
  isActive: Boolean(b.isActive)
})

function removeFile(imagePath) {
  if (!imagePath || !imagePath.startsWith('/uploads/banners/')) return
  fs.unlink(path.join(UPLOAD_ROOT, 'banners', path.basename(imagePath)), () => {})
}

const cleanup = (file) => file && removeFile(`/uploads/banners/${file.filename}`)

function parseInput(body, { partial }) {
  const data = {}
  const errors = []
  const has = (k) => body[k] !== undefined

  const text = (key, max, label, { required = false } = {}) => {
    if (!partial && !has(key) && required) return errors.push({ field: key, message: `${label} é obrigatório.` })
    if (!has(key)) return
    const v = String(body[key] ?? '').trim()
    if (required && !v) return errors.push({ field: key, message: `${label} é obrigatório.` })
    if (v.length > max) return errors.push({ field: key, message: `${label} aceita até ${max} caracteres.` })
    data[key] = v || null
  }

  text('title', 100, 'O título', { required: true })
  text('kicker', 60, 'O texto pequeno')
  text('highlight', 100, 'O destaque')
  text('text', 200, 'O texto')
  text('buttonText', 40, 'O texto do botão')

  if (has('linkUrl')) {
    const url = String(body.linkUrl ?? '').trim()
    // link interno ("/produtos...") ou externo http(s); "//site" e "javascript:" são recusados
    const ok = url === '' || (/^\/(?!\/)\S*$/.test(url)) || /^https?:\/\/\S+$/i.test(url)
    if (!ok || url.length > 300) {
      errors.push({ field: 'linkUrl', message: 'Use um link interno (ex.: /produtos?promo=true) ou começando com https://.' })
    } else data.linkUrl = url || null
  }

  if (has('position')) {
    const n = Number(body.position)
    if (!Number.isInteger(n) || n < 0 || n > 999) {
      errors.push({ field: 'position', message: 'A ordem deve ser um número inteiro de 0 a 999.' })
    } else data.position = n
  }

  if (has('isActive')) data.isActive = bool(body.isActive)

  if (has('imageUrl') && body.imageUrl !== '') {
    const url = String(body.imageUrl).trim()
    if (!/^https?:\/\/\S+$/i.test(url) || url.length > 500) {
      errors.push({ field: 'imageUrl', message: 'A URL da imagem deve começar com https://.' })
    } else data.image = url
  }

  if (data.buttonText && !(data.linkUrl ?? body._currentLink)) {
    errors.push({ field: 'linkUrl', message: 'Informe o link do botão.' })
  }

  if (errors.length) {
    const err = httpError('Dados inválidos.', 400)
    err.errors = errors
    throw err
  }
  return data
}

// público: só banners ativos, na ordem definida
async function listPublic() {
  const rows = await Banner.findAll({
    where: { isActive: true },
    order: [['position', 'ASC'], ['id', 'ASC']],
    limit: MAX_ACTIVE_HINT
  })
  return rows.map(toDTO)
}

async function listAdmin() {
  const rows = await Banner.findAll({ order: [['position', 'ASC'], ['id', 'ASC']] })
  return rows.map(toDTO)
}

async function create(body, file) {
  let data
  try {
    data = parseInput(body, { partial: false })
  } catch (err) {
    cleanup(file)
    throw err
  }
  if (file) data.image = `/uploads/banners/${file.filename}`

  try {
    return toDTO(await Banner.create(data))
  } catch (err) {
    cleanup(file)
    throw err
  }
}

async function update(id, body, file) {
  const banner = await Banner.findByPk(id)
  if (!banner) {
    cleanup(file)
    throw httpError('Banner não encontrado.', 404)
  }

  let data
  try {
    data = parseInput({ ...body, _currentLink: banner.linkUrl }, { partial: true })
  } catch (err) {
    cleanup(file)
    throw err
  }

  const oldImage = banner.image
  if (file) data.image = `/uploads/banners/${file.filename}`
  // removeImage=true → volta ao banner sem foto
  if (!file && bool(body.removeImage)) data.image = null

  await banner.update(data)
  if (oldImage && data.image !== undefined && data.image !== oldImage) removeFile(oldImage)

  return toDTO(banner)
}

async function remove(id) {
  const banner = await Banner.findByPk(id)
  if (!banner) throw httpError('Banner não encontrado.', 404)
  await banner.destroy()
  removeFile(banner.image)
}

module.exports = { listPublic, listAdmin, create, update, remove }
