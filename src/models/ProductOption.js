const { Model, DataTypes } = require('sequelize');

class ProductOption extends Model {
  static initModel(sequelize) {
    ProductOption.init(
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
        title: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        shape: {
          type: DataTypes.ENUM('square', 'circle'),
          allowNull: true,
          defaultValue: 'square',
        },
        radius: {
          type: DataTypes.INTEGER,
          allowNull: true,
          defaultValue: 0,
        },
        type: {
          type: DataTypes.ENUM('text', 'color'),
          allowNull: true,
          defaultValue: 'text',
        },
        // Valores separados por vírgula, ex.: "P,M,G" ou "#000,#FFF"
        values: {
          type: DataTypes.STRING,
          allowNull: false,
        },
      },
      {
        sequelize,
        modelName: 'ProductOption',
        tableName: 'product_options',
        timestamps: false,
        underscored: true,
      },
    );
    return ProductOption;
  }

  static associate(models) {
    ProductOption.belongsTo(models.Product, { foreignKey: 'product_id', as: 'product' });
  }

  /** Formato da API: `values` vira array. */
  toPublicJSON() {
    return {
      id: this.id,
      title: this.title,
      shape: this.shape,
      radius: this.radius,
      type: this.type,
      values: this.values ? this.values.split(',') : [],
    };
  }
}

module.exports = ProductOption;
