/**
 * Roda antes de cada arquivo de teste (configurado em "jest.setupFiles" no package.json).
 * Define variáveis de ambiente próprias para os testes.
 */
const os = require('os');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo-usado-apenas-nos-testes';
process.env.APP_URL = 'http://localhost:3000';
// As imagens dos testes vão para uma pasta temporária, longe do projeto.
process.env.MEDIA_DIR = path.join(os.tmpdir(), `digital-store-test-media-${process.pid}`);
