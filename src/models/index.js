/**
 * Cria a conexão com o banco e registra todos os models.
 *
 * Os models são listados explicitamente (em vez de ler a pasta
 * automaticamente): fica mais fácil de entender e de achar erros.
 */
const { Sequelize } = require('sequelize');
const databaseConfig = require('../config/database');
const env = require('../config/env');

const User = require('./User');
const Category = require('./Category');
const Product = require('./Product');
const ProductImage = require('./ProductImage');
const ProductOption = require('./ProductOption');
const ProductCategory = require('./ProductCategory');

const config = databaseConfig[env.nodeEnv];
const sequelize = new Sequelize(config);

const models = {
  User: User.initModel(sequelize),
  Category: Category.initModel(sequelize),
  Product: Product.initModel(sequelize),
  ProductImage: ProductImage.initModel(sequelize),
  ProductOption: ProductOption.initModel(sequelize),
  ProductCategory: ProductCategory.initModel(sequelize),
};

// As associações só podem ser criadas depois que TODOS os models existem.
Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') {
    model.associate(models);
  }
});

module.exports = { sequelize, Sequelize, ...models };
