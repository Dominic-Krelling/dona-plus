const path = require('path')
const crypto = require('crypto')
const multer = require('multer')
const { VALIDATION } = require('../../config/constants')

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'public', 'uploads')
const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }

// Uma pasta por tipo de imagem (produtos, banners). Nome gerado por nós (nunca o do
// cliente) + extensão pelo MIME validado.
function makeUploader(folder) {
  return multer({
    storage: multer.diskStorage({
      destination: path.join(UPLOAD_ROOT, folder),
      filename: (req, file, cb) => cb(null, crypto.randomUUID() + ALLOWED[file.mimetype])
    }),
    limits: { fileSize: VALIDATION.IMAGE_MAX_BYTES },
    fileFilter: (req, file, cb) => {
      if (!ALLOWED[file.mimetype]) {
        const err = new Error('Envie a imagem em JPG, PNG ou WEBP.')
        err.status = 400
        return cb(err)
      }
      cb(null, true)
    }
  }).single('image')
}

module.exports = {
  uploadProductImage: makeUploader('products'),
  uploadBannerImage: makeUploader('banners'),
  UPLOAD_ROOT
}
