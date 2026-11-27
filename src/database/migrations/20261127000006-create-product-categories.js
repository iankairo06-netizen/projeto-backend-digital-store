'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('product_categories', {
      product_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true, // chave primária composta (product_id + category_id)
        references: { model: 'products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      category_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: { model: 'categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE', // apagar a categoria remove só a ligação, não o produto
      },
    });

    // Não criamos índice manual para as chaves estrangeiras: o MySQL (InnoDB)
    // já cria um índice automaticamente para cada FK.
  },

  async down(queryInterface) {
    await queryInterface.dropTable('product_categories');
  },
};
