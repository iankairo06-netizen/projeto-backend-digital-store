'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('product_images', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      product_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        // Chave estrangeira: só aceita ids que existem em products.
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE', // apagar o produto apaga as imagens
      },
      enabled: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        defaultValue: false,
      },
      path: {
        type: Sequelize.STRING,
        allowNull: false,
      },
    });

    // Não criamos índice manual para as chaves estrangeiras: o MySQL (InnoDB)
    // já cria um índice automaticamente para cada FK.
  },

  async down(queryInterface) {
    await queryInterface.dropTable('product_images');
  },
};
