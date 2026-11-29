// Catálogo de demonstração da Dona Plus. As "fotos" são ilustrações geradas por
// scripts/generateSeedImages.js (public/uploads/seed). Troque por fotos reais no painel admin.
//
// [nome, categoria, preço, preço anterior|null, plus size, vendidos, dias desde o cadastro, estoque, tipo, matiz, descrição]
const slugify = (text) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const RAW = [
  // ---- Vestidos
  ['Vestido Midi Floral', 'vestidos', 159.9, null, false, 4, 2, 30, 'dress', 340, 'Midi leve com estampa floral e cintura marcada.'],
  ['Vestido Longo Elegance', 'vestidos', 189.9, 239.9, false, 41, 60, 25, 'dress-long', 265, 'Longo fluido, ideal para eventos e jantares.'],
  ['Vestido Plus Wrap', 'vestidos', 179.9, null, true, 12, 5, 18, 'dress-wrap', 20, 'Transpassado que valoriza a cintura. Linha plus size.'],
  ['Vestido Tubinho Social', 'vestidos', 139.9, null, false, 18, 40, 22, 'dress-tube', 215, 'Tubinho de alfaiataria para o trabalho.'],
  ['Vestido Camisa Listrado', 'vestidos', 149.9, 179.9, false, 33, 75, 15, 'dress', 195, 'Estilo camisão com cinto e listras discretas.'],
  ['Vestido Plus Festa Bordô', 'vestidos', 229.9, null, true, 9, 7, 12, 'dress-long', 345, 'Vestido de festa com caimento perfeito. Plus size.'],
  ['Vestido Curto Verão', 'vestidos', 99.9, 129.9, false, 27, 85, 3, 'dress-tube', 45, 'Curto e leve para os dias quentes. Últimas unidades!'],
  ['Vestido Plus Midi Azul', 'vestidos', 169.9, null, true, 6, 3, 20, 'dress', 220, 'Midi confortável com bolsos laterais. Plus size.'],
  ['Vestido Gola Alta Tricô', 'vestidos', 199.9, null, false, 2, 1, 14, 'dress-tube', 30, 'Tricô macio com gola alta para dias frescos.'],
  // ---- Blusas
  ['Blusa de Linho Essencial', 'blusas', 89.9, null, false, 3, 1, 40, 'blouse', 95, 'Linho respirável, corte reto e atemporal.'],
  ['Blusa Manga Bufante', 'blusas', 99.9, 119.9, false, 36, 70, 28, 'blouse-puff', 330, 'Mangas bufantes e delicadas.'],
  ['Blusa Plus Cetim', 'blusas', 109.9, null, true, 9, 8, 24, 'blouse', 285, 'Cetim com toque sedoso. Linha plus size.'],
  ['Camisa Social Feminina', 'blusas', 119.9, null, false, 2, 3, 35, 'shirt', 205, 'Camisa de algodão com botões e punho clássico.'],
  ['Blusa Cropped Canelada', 'blusas', 59.9, 79.9, false, 44, 95, 50, 'blouse', 15, 'Canelada, versátil e confortável.'],
  ['Blusa Plus Ombro a Ombro', 'blusas', 89.9, null, true, 11, 11, 26, 'blouse-puff', 350, 'Decote ombro a ombro. Plus size.'],
  ['Regata Básica Algodão', 'blusas', 39.9, null, false, 58, 100, 80, 'tank', 60, 'A regata que combina com tudo.'],
  ['Blusa Tricô Listrada', 'blusas', 129.9, null, false, 5, 6, 16, 'blouse', 190, 'Tricô listrado para meia-estação.'],
  ['Camisa Plus Oversize', 'blusas', 139.9, 159.9, true, 14, 55, 19, 'shirt', 160, 'Modelagem ampla e confortável. Plus size.'],
  ['Blusa Estampada Tropical', 'blusas', 79.9, null, false, 8, 9, 0, 'blouse-puff', 140, 'Estampa tropical. Esgotada por enquanto!'],
  // ---- Calças
  ['Calça Alfaiataria', 'calcas', 149.9, null, false, 5, 4, 30, 'pants', 215, 'Alfaiataria com cintura alta e vinco.'],
  ['Calça Wide Leg Jeans', 'calcas', 169.9, 199.9, false, 52, 90, 21, 'pants-wide', 210, 'Jeans de perna larga, cintura alta.'],
  ['Calça Plus Flare', 'calcas', 159.9, null, true, 7, 12, 17, 'pants-wide', 270, 'Flare com elastano. Plus size.'],
  ['Calça Pantalona Crepe', 'calcas', 139.9, null, false, 16, 45, 23, 'pants-wide', 335, 'Crepe fluido que não amassa.'],
  ['Legging Plus Compressão', 'calcas', 89.9, 109.9, true, 39, 88, 45, 'pants', 280, 'Compressão leve e cós alto. Plus size.'],
  ['Calça Jogger Moletom', 'calcas', 119.9, null, false, 10, 14, 29, 'pants', 35, 'Moletom macio com punho nos tornozelos.'],
  ['Calça Skinny Preta', 'calcas', 129.9, null, false, 21, 50, 33, 'pants', 230, 'Skinny com bom caimento e elastano.'],
  ['Calça Plus Cargo', 'calcas', 179.9, null, true, 4, 2, 11, 'pants-wide', 100, 'Cargo com bolsos funcionais. Plus size.'],
  // ---- Acessórios
  ['Bolsa Tiracolo Couro', 'acessorios', 129.9, null, false, 6, 6, 20, 'bag', 25, 'Bolsa tiracolo em couro sintético.'],
  ['Lenço de Seda Estampado', 'acessorios', 49.9, null, false, 15, 45, 40, 'scarf', 320, 'Lenço versátil: pescoço, cabelo ou bolsa.'],
  ['Colar Dourado Delicado', 'acessorios', 59.9, 74.9, false, 28, 80, 35, 'necklace', 45, 'Banhado a ouro, pingente delicado.'],
  ['Cinto Trançado', 'acessorios', 39.9, null, false, 1, 0, 50, 'belt', 30, 'Cinto trançado com fivela dourada.'],
  ['Bolsa Shopper Grande', 'acessorios', 159.9, null, false, 13, 10, 16, 'bag', 200, 'Espaçosa, cabe notebook e o dia todo.'],
  ['Brinco Argola Dourada', 'acessorios', 34.9, null, false, 47, 98, 60, 'necklace', 48, 'Argola média banhada a ouro.'],
  ['Cinto Plus Elástico', 'acessorios', 44.9, null, true, 3, 5, 30, 'belt', 15, 'Elástico ajustável. Linha plus size.'],
  ['Lenço Poá Clássico', 'acessorios', 42.9, 54.9, false, 12, 60, 25, 'scarf', 355, 'Poá atemporal em tecido leve.'],
  ['Bolsa Baú Pequena', 'acessorios', 119.9, null, false, 7, 4, 13, 'bag', 330, 'Formato baú com alça removível.'],
  ['Colar Pérolas', 'acessorios', 69.9, null, false, 9, 13, 22, 'necklace', 40, 'Pérolas cultivadas com fecho dourado.']
]

const PRODUCTS = RAW.map(([name, category, price, originalPrice, isPlusSize, soldCount, days, stock, type, hue, description]) => ({
  name, category, price, originalPrice, isPlusSize, soldCount, days, stock, type, hue, description,
  slug: slugify(name),
  image: `/uploads/seed/${slugify(name)}.svg`
}))

const BANNERS = [
  {
    slug: 'banner-nova-colecao', hue: 345,
    kicker: 'Nova coleção', title: 'Vista a sua', highlight: 'melhor versão',
    text: 'Moda que valoriza você, em todos os momentos.',
    buttonText: 'Conheça a nova coleção', linkUrl: '/produtos?isNew=true', position: 0
  },
  {
    slug: 'banner-promocoes', hue: 20,
    kicker: 'Aproveite', title: 'Promoções', highlight: 'imperdíveis',
    text: 'Peças selecionadas com preço especial.',
    buttonText: 'Ver promoções', linkUrl: '/produtos?promo=true', position: 1
  },
  {
    slug: 'banner-plus-size', hue: 275,
    kicker: 'Linha Plus Size', title: 'Moda plus size', highlight: 'com a sua cara',
    text: 'Caimento, conforto e estilo em todos os tamanhos.',
    buttonText: 'Descobrir a linha', linkUrl: '/produtos?line=plus', position: 2
  }
].map((b) => ({ ...b, image: `/uploads/seed/${b.slug}.svg` }))

module.exports = { PRODUCTS, BANNERS }
