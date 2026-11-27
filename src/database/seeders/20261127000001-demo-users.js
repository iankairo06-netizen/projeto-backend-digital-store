'use strict';

const bcrypt = require('bcrypt');

/**
 * Seeder = dados iniciais para testar a API.
 * Rodar: npm run db:seed
 *
 * Usuário de exemplo -> e-mail: admin@digitalstore.com | senha: 123@123
 *
 * @type {import('sequelize-cli').Migration}
 */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert('users', [
      {
        id: 1,
        firstname: 'Admin',
        surname: 'Digital Store',
        email: 'admin@digitalstore.com',
        // Seeders não passam pelos hooks do model, então geramos o hash aqui.
        password: await bcrypt.hash('123@123', 10),
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: 'admin@digitalstore.com' });
  },
};
