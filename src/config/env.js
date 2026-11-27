/**
 * Centraliza as variáveis de ambiente em um único objeto.
 * Vantagem: o resto do código não lê process.env espalhado por aí,
 * e os valores padrão ficam documentados em um só lugar.
 */
const path = require('path');
require('dotenv').config();

const nodeEnv = process.env.NODE_ENV || 'development';
const port = Number(process.env.PORT) || 3000;

const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port,
  appUrl: (process.env.APP_URL || `http://localhost:${port}`).replace(/\/$/, ''),
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  // Pasta onde as imagens dos produtos são salvas (servida em /media)
  mediaDir: process.env.MEDIA_DIR || path.resolve(__dirname, '..', '..', 'public', 'media'),
};

// Falhar cedo: sem segredo do JWT a autenticação ficaria insegura.
if (!env.jwt.secret) {
  if (env.isProduction) {
    throw new Error('A variável JWT_SECRET é obrigatória em produção.');
  }
  env.jwt.secret = 'segredo-apenas-para-desenvolvimento';
  if (!env.isTest) {
    console.warn('[aviso] JWT_SECRET não definido no .env. Usando um segredo de desenvolvimento.');
  }
}

module.exports = env;
