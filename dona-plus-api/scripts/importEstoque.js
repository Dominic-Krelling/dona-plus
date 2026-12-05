// Importa a listagem de estoque da loja (scripts/data/estoque.json) para o banco.
//
//   npm run import-estoque                 -> publica só o que tem estoque > 0 (padrão)
//   npm run import-estoque -- --todos      -> publica TODOS os itens (os sem estoque aparecem "Esgotado")
//   npm run import-estoque -- --sem-demo   -> oculta os produtos de demonstração (os que não têm código)
//   npm run import-estoque -- --arquivo caminho/outro.json
//   npm run import-estoque -- --simular    -> só mostra o resumo, não grava nada
//
// Pode rodar quantas vezes quiser: o código do produto (sku) identifica o item.
// Em produtos que já existem atualiza SÓ estoque e preço (nome, descrição e foto editados no painel ficam).
require('dotenv').config()
const fs = require('fs')
const path = require('path')
const sequelize = require('../config/database')
require('../config/associations')
const Category = require('../modules/category/categoryModel')
const Product = require('../modules/product/productModel')
const { CATEGORIES } = require('../config/constants')

const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const fileArg = args.includes('--arquivo') ? args[args.indexOf('--arquivo') + 1] : null
const FILE = fileArg ? path.resolve(fileArg) : path.join(__dirname, 'data', 'estoque.json')

const strip = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()

// ordem importa: a primeira regra que casar vence
const RULES = [
  ['acessorios', /\b(BOLSA|CARTEIRA|CLUTCH|BRINCO|COLAR|CINTOS?|CACHECOL|LENCOS?|MOCHILA|CHOKER|SHOPPING|TRANSVERSAL|BOOT|PULSEIRA|ANEL)\b/],
  ['conjuntos', /^(CONJUNTO|CJTO)\b/],
  ['macacoes', /^(MACACAO|MACAQUINHOS?|MACAC)/],
  ['vestidos', /^(VESTIDOS?|CHEMISE|CHAMISE|MAXI|MAX|MINI)\b/],
  ['saias', /^SAIAS?\b/],
  ['shorts-bermudas', /^(SHORTS?|BERMUDA|BERM|JORTS|BIKER)\b/],
  ['casacos-jaquetas', /^(JAQUETA|CASACO|CASACOM|CASAQUETO|BLAZER|CARDIGAN|CARDIGA|PARKA|BOMBER|BLUSAO|COLETE|PONCHO|SOBRETUDO|KIMONO|TRECH|TRENCH)\b/],
  ['calcas', /^(CALCA|CALC|CALCAVISC|WIDE|PANTALONA|PANTACOURT|LEGGING|RETA|SKINNY|JEANS)/],
  ['blusas', /^(BLUSA|BLCUSA|REGATA|CROPPED|CAMISA|CAMISAS|CAMISETA|CAMISETE|T-SHIRT|TEE|TOP|BODY|TERMICA)\b/]
]

function categoryOf(name) {
  const n = strip(name)
  for (const [slug, re] of RULES) if (re.test(n)) return slug
  return 'outros'
}

const FIXES = [
  [/\bBERM\b/g, 'Bermuda'], [/\bCJTO\b/g, 'Conjunto'], [/\bBLÇUSA\b/g, 'Blusa'], [/\bCALÇ\b/g, 'Calça'],
  [/\bCALÇAVISC\b/g, 'Calça Visc'], [/\bCARDIGA\b/g, 'Cardigan'], [/\bCASACOM\b/g, 'Casaco'],
  [/\bCHAMISE\b/g, 'Chemise'], [/\bMACAQUINHOS\b/g, 'Macaquinho'], [/\bVESTIDOS\b/g, 'Vestido'], [/\bCINTOS\b/g, 'Cinto']
]
const SMALL = new Set(['DE', 'DA', 'DO', 'E', 'EM', 'COM', 'C/', 'PARA', 'A', 'NA', 'NO'])

function niceName(raw) {
  let t = raw.replace(/\s+/g, ' ').trim()
  for (const [re, to] of FIXES) t = t.replace(re, to.toUpperCase())
  return t
    .split(' ')
    .map((w, i) => {
      if (/^\d/.test(w) || w.length <= 1 && !SMALL.has(w)) return w
      if (i > 0 && SMALL.has(w)) return w.toLowerCase()
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    })
    .join(' ')
}

const isPlus = (item) => /PLUS/.test(strip(item.name)) || /PLUS|\bG[1-4]\b|\b(4[4-9]|5\d)\b/.test(strip(item.size || ''))

function sizeLabel(size) {
  const s = (size || '').trim()
  if (!s) return ''
  if (/^(UNICO|UNICA)$/.test(strip(s))) return 'Tamanho único'
  return s
}

function describe(item) {
  const sz = sizeLabel(item.size)
  const kind = categoryOf(item.name) === 'acessorios' ? 'Acessório' : 'Peça'
  return `${kind} da coleção Dona Plus. ${sz ? `Tamanhos: ${sz}.` : 'Consulte os tamanhos disponíveis na loja.'} Código ${item.code}.`
}

async function main() {
  const items = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  const publishAll = flag('todos')

  // nome público único: homônimos ganham o tamanho e, se ainda iguais, o código
  const names = items.map((i) => niceName(i.name))
  const count = {}
  names.forEach((n) => { count[n] = (count[n] || 0) + 1 })
  const seen = {}
  const finalNames = items.map((item, idx) => {
    let n = names[idx]
    if (count[n] > 1) {
      const sz = sizeLabel(item.size)
      n = sz ? `${n} (${sz})` : n
    }
    seen[n] = (seen[n] || 0) + 1
    return n
  })
  const seen2 = {}
  finalNames.forEach((n, idx) => {
    seen2[n] = (seen2[n] || 0) + 1
    if (seen[n] > 1) finalNames[idx] = `${n} - cód. ${items[idx].code}`
  })

  const summary = { total: items.length, novos: 0, atualizados: 0, semPreco: [], ativos: 0, ocultos: 0, negativos: 0 }
  const perCat = {}
  const plan = []

  items.forEach((item, idx) => {
    const slug = categoryOf(item.name)
    const stock = Math.max(0, item.stock)
    if (item.stock < 0) summary.negativos++
    if (!(item.price > 0)) { summary.semPreco.push(`${item.code} ${item.name}`); return }
    const active = publishAll || stock > 0
    perCat[slug] = (perCat[slug] || 0) + 1
    plan.push({ item, slug, stock, active, name: finalNames[idx], idx })
  })

  if (flag('simular')) {
    console.log('SIMULAÇÃO (nada foi gravado)')
    console.log(`Itens no arquivo: ${summary.total} | com preço válido: ${plan.length}`)
    console.log(`Seriam publicados: ${plan.filter((p) => p.active).length} | ocultos (sem estoque): ${plan.filter((p) => !p.active).length}`)
    console.log('Por categoria:', perCat)
    console.log('Sem preço (ignorados):', summary.semPreco)
    return
  }

  await sequelize.sync()

  const cats = {}
  for (const c of CATEGORIES) {
    const [category] = await Category.findOrCreate({ where: { slug: c.slug }, defaults: c })
    cats[c.slug] = category
  }

  for (const p of plan) {
    const sku = String(p.item.code)
    const existing = await Product.findOne({ where: { sku } })

    if (existing) {
      await existing.update({ stock: p.stock, price: p.item.price, ...(flag('todos') ? { isActive: p.active } : {}) })
      summary.atualizados++
      continue
    }

    // dias de cadastro "espalhados" para a vitrine de Novidades não mostrar tudo como novo
    const days = Number(sku.slice(-3).replace(/\D/g, '') || 0) % 90
    await Product.create({
      sku,
      name: p.name.slice(0, 150),
      description: describe(p.item),
      price: p.item.price,
      originalPrice: null,
      categoryId: cats[p.slug].id,
      isPlusSize: isPlus(p.item),
      stock: p.stock,
      soldCount: 0,
      isActive: p.active,
      image: null,
      createdAt: new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    })
    summary.novos++
  }

  if (flag('sem-demo')) {
    const [n] = await Product.update({ isActive: false }, { where: { sku: null } })
    console.log(`Produtos de demonstração ocultados: ${n}`)
  }

  const published = await Product.count({ where: { isActive: true, sku: { [require('sequelize').Op.ne]: null } } })
  console.log(`Arquivo: ${items.length} itens | novos: ${summary.novos} | atualizados: ${summary.atualizados}`)
  console.log(`Publicados no site (do estoque): ${published}`)
  console.log(`Estoque negativo no sistema (gravado como 0): ${summary.negativos}`)
  if (summary.semPreco.length) console.log('Ignorados por falta de preço:', summary.semPreco)
  console.log('Por categoria:', perCat)
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1 })
  .finally(() => sequelize.close())
