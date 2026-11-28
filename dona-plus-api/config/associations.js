const Category = require('../modules/category/categoryModel')
const Product = require('../modules/product/productModel')

// Só a relação produto → categoria é uma chave estrangeira real.
// Favoritos/carrinho/itens de pedido guardam ids simples; a limpeza ao remover
// um produto é feita em transação no serviço do admin.
Product.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' })
Category.hasMany(Product, { foreignKey: 'categoryId', as: 'products' })
