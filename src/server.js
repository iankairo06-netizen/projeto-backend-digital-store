/**
 * Ponto de entrada: confere a conexão com o banco e sobe o servidor HTTP.
 */
const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Banco de dados conectado.');
  } catch (error) {
    console.error('Não foi possível conectar ao banco de dados:', error.message);
    console.error('Confira as variáveis DB_* no arquivo .env e se o MySQL está rodando.');
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`API rodando em ${env.appUrl}`);
    console.log(`Documentação em ${env.appUrl}/docs`);
  });
}

start();
