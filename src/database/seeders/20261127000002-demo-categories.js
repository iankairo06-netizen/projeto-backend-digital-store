'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const categories = [
      { id: 1, name: 'Tênis', slug: 'tenis', use_in_menu: true },
      { id: 2, name: 'Camisetas', slug: 'camisetas', use_in_menu: true },
      { id: 3, name: 'Calças', slug: 'calcas', use_in_menu: true },
      { id: 4, name: 'Bonés', slug: 'bones', use_in_menu: true },
      { id: 5, name: 'Headphones', slug: 'headphones', use_in_menu: true },
      { id: 6, name: 'Ofertas', slug: 'ofertas', use_in_menu: false },
      { id: 7, name: 'Black Friday', slug: 'black-friday', use_in_menu: false },
    ];

    await queryInterface.bulkInsert(
      'categories',
      categories.map((category) => ({ ...category, created_at: now, updated_at: now })),
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('categories', { id: [1, 2, 3, 4, 5, 6, 7] });
  },
};
