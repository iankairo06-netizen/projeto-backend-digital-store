/**
 * Configuração do banco usada pela aplicação E pelo sequelize-cli
 * (migrations e seeders). Cada ambiente (development, test, production)
 * pode apontar para um banco diferente.
 */
require('dotenv').config();

// Opções comuns a todos os models:
// - underscored: colunas em snake_case (created_at, updated_at, product_id)
// - timestamps: cria/atualiza created_at e updated_at automaticamente
const define = {
  underscored: true,
  timestamps: true,
};

const mysql = {
  dialect: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'digital_store',
  logging: false,
  define,
};

module.exports = {
  development: mysql,

  // Nos testes usamos SQLite em memória por padrão: roda sem instalar MySQL
  // e cada execução começa com o banco limpo.
  // Para testar contra o MySQL, defina DB_DIALECT=mysql.
  test:
    process.env.DB_DIALECT === 'mysql'
      ? { ...mysql, database: process.env.DB_NAME || 'digital_store_test' }
      : { dialect: 'sqlite', storage: ':memory:', logging: false, define },

  production: mysql,
};
