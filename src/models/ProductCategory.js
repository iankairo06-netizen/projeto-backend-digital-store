const { Model, DataTypes } = require('sequelize');

/**
 * Tabela intermediária da relação N:N entre produtos e categorias.
 * A chave primária é composta (product_id + category_id), o que impede
 * ligar o mesmo produto à mesma categoria duas vezes.
 */
class ProductCategory extends Model {
  static initModel(sequelize) {
    ProductCategory.init(
      {
        product_id: {
          type: DataTypes.INTEGER,
          allowNull: false,
          primaryKey: true,
          references: { model: 'products', key: 'id' },
          onDelete: 'CASCADE',
        },
        category_id: {
          type: DataTypes.INTEGER,
          allowNull: false,
          primaryKey: true,
          references: { model: 'categories', key: 'id' },
          onDelete: 'CASCADE',
        },
      },
      {
        sequelize,
        modelName: 'ProductCategory',
        tableName: 'product_categories',
        timestamps: false,
        underscored: true,
      },
    );
    return ProductCategory;
  }
}

module.exports = ProductCategory;
