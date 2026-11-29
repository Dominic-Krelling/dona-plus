const router = require('express').Router()
const { body } = require('express-validator')
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { handle } = require('../user/userValidator')
const { STORE } = require('../../config/constants')
const NewsletterSubscriber = require('./newsletterModel')
const shippingService = require('./shippingService')

// RF13 – Newsletter: valida e-mail e consentimento. Repetir o mesmo e-mail não é erro
// (e não revela se o e-mail já estava na lista).
router.post('/newsletter', [
  body('email').trim().isEmail().withMessage('Informe um e-mail válido.').normalizeEmail(),
  body('consent').custom((v) => v === true)
    .withMessage('É necessário aceitar receber as novidades para se cadastrar.'),
  handle
], asyncHandler(async (req, res) => {
  const { email } = req.body

  try {
    await NewsletterSubscriber.findOrCreate({ where: { email }, defaults: { email, consent: true } })
  } catch (err) {
    if (err.name !== 'SequelizeUniqueConstraintError') throw err
  }

  return success(res, null, 'Pronto! Você vai receber as novidades da Dona Plus.', 201)
}))

// RF14 – Atendimento: informações de suporte (conteúdo da Central de Ajuda)
router.get('/support', asyncHandler(async (req, res) => success(res, {
  contacts: [
    { label: 'WhatsApp', value: '(00) 90000-0000' },
    { label: 'E-mail', value: 'atendimento@donaplus.com.br' },
    { label: 'Horário', value: 'Segunda a sexta, das 9h às 18h' }
  ],
  faq: [
    { question: 'Como acompanho meu pedido?', answer: 'Em "Minha conta > Meus pedidos" você vê o status de cada compra.' },
    { question: 'Qual o prazo para trocas e devoluções?', answer: 'Você tem até 7 dias após o recebimento para solicitar a troca ou devolução.' },
    { question: 'Posso parcelar?', answer: `Sim, em até ${STORE.MAX_INSTALLMENTS}x sem juros no cartão de crédito, com parcela mínima de R$ ${STORE.MIN_INSTALLMENT_VALUE},00.` },
    { question: 'Como funciona o frete grátis?', answer: `Compras acima de R$ ${STORE.FREE_SHIPPING_MIN} têm frete grátis. Nas demais, o frete é calculado pelo CEP de entrega.` },
    { question: 'Como usar o cupom BEMVINDA?', answer: `Informe ${STORE.WELCOME_COUPON} no pedido: ${STORE.WELCOME_DISCOUNT_PERCENT}% de desconto na primeira compra.` }
  ]
})))

// Regras comerciais para o front exibir a faixa de benefícios sem "números mágicos" duplicados
router.get('/store-info', asyncHandler(async (req, res) => success(res, {
  freeShippingMin: STORE.FREE_SHIPPING_MIN,
  maxInstallments: STORE.MAX_INSTALLMENTS,
  minInstallmentValue: STORE.MIN_INSTALLMENT_VALUE,
  welcomeCoupon: STORE.WELCOME_COUPON,
  welcomeDiscountPercent: STORE.WELCOME_DISCOUNT_PERCENT
})))

// Cotação de frete pelo CEP (público: a tela do carrinho/checkout consulta antes de comprar)
router.post('/shipping/quote', [
  body('cep').custom((v) => typeof v === 'string' || typeof v === 'number').withMessage('Informe o CEP.'),
  handle
], asyncHandler(async (req, res) => success(res, shippingService.quote(req.body.cep))))

module.exports = router
