const { Model, DataTypes } = require('sequelize');

class Product extends Model {
  static initModel(sequelize) {
    Product.init(
      {
        id: {
          type: DataTypes.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        enabled: {
          type: DataTypes.BOOLEAN,
          allowNull: true,
          defaultValue: false,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        slug: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        use_in_menu: {
          type: DataTypes.BOOLEAN,
          allowNull: true,
          defaultValue: false,
        },
        stock: {
          type: DataTypes.INTEGER,
          allowNull: true,
          defaultValue: 0,
        },
        description: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        price: {
          type: DataTypes.FLOAT,
          allowNull: false,
        },
        price_with_discount: {
          type: DataTypes.FLOAT,
          allowNull: false,
        },
      },
      {
        sequelize,
        modelName: 'Product',
        tableName: 'products',
        timestamps: true,
        underscored: true,
      },
    );
    return Product;
  }

  static associate(models) {
    // 1:N -> um produto tem várias imagens e várias opções.
    // onDelete CASCADE: apagar o produto apaga as imagens/opções junto.
    Product.hasMany(models.ProductImage, {
      foreignKey: 'product_id',
      as: 'images',
      onDelete: 'CASCADE',
    });
    Product.hasMany(models.ProductOption, {
      foreignKey: 'product_id',
      as: 'options',
      onDelete: 'CASCADE',
    });

    // N:N com categorias.
    Product.belongsToMany(models.Category, {
      through: models.ProductCategory,
      foreignKey: 'product_id',
      otherKey: 'category_id',
      as: 'categories',
    });

    // Acesso direto à tabela de ligação: permite buscar só os category_ids
    // em UMA consulta separada, sem trazer os dados completos das categorias.
    Product.hasMany(models.ProductCategory, {
      foreignKey: 'product_id',
      as: 'categoryLinks',
      onDelete: 'CASCADE',
    });
  }
}

module.exports = Product;
