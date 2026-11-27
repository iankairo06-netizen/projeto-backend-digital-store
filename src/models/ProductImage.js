const { Model, DataTypes } = require('sequelize');

class ProductImage extends Model {
  static initModel(sequelize) {
    ProductImage.init(
      {
        id: {
          type: DataTypes.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        product_id: {
          type: DataTypes.INTEGER,
          allowNull: false,
          references: { model: 'products', key: 'id' },
          onDelete: 'CASCADE',
        },
        enabled: {
          type: DataTypes.BOOLEAN,
          allowNull: true,
          defaultValue: false,
        },
        // Caminho RELATIVO da imagem no servidor (ex.: media/products/1/foto.png).
        // A URL completa é montada na resposta, assim trocar de domínio não exige mudar o banco.
        path: {
          type: DataTypes.STRING,
          allowNull: false,
        },
      },
      {
        sequelize,
        modelName: 'ProductImage',
        tableName: 'product_images',
        timestamps: false, // a documentação não pede datas nesta tabela
        underscored: true,
      },
    );
    return ProductImage;
  }

  static associate(models) {
    ProductImage.belongsTo(models.Product, { foreignKey: 'product_id', as: 'product' });
  }
}

module.exports = ProductImage;
