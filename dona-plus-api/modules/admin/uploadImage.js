const path = require('path')
const crypto = require('crypto')
const multer = require('multer')
const { VALIDATION } = require('../../config/constants')

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'public', 'uploads', 'products')
const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // nome gerado por nós (nunca o do cliente) + extensão pelo MIME validado
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + ALLOWED[file.mimetype])
})

const upload = multer({
  storage,
  limits: { fileSize: VALIDATION.IMAGE_MAX_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED[file.mimetype]) {
      const err = new Error('Envie a imagem em JPG, PNG ou WEBP.')
      err.status = 400
      return cb(err)
    }
    cb(null, true)
  }
})

module.exports = { uploadProductImage: upload.single('image'), UPLOAD_DIR }
