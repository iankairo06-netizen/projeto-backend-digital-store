/**
 * Monta a aplicação Express (middlewares, rotas, documentação e erros).
 * Fica separado do server.js para que os testes possam usar o `app`
 * sem abrir uma porta de verdade.
 */
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const env = require('./config/env');
const routes = require('./routes');
const openapi = require('./docs/openapi');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Query strings no modo "simple" (padrão do Express 5): option[45]=GG,PP chega como
// a chave "option[45]" e é tratada no productValidator.
app.set('query parser', 'simple');
// Não revela que o servidor usa Express (detalhe de segurança)
app.disable('x-powered-by');

app.use(cors());
// Limite maior que o padrão (100kb) porque as imagens chegam em base64
app.use(express.json({ limit: '10mb' }));

// Imagens dos produtos: http://localhost:3000/media/...
app.use('/media', express.static(env.mediaDir));

// Documentação interativa (Swagger)
app.get('/docs.json', (req, res) => res.json(openapi));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Digital Store API' }));

app.get('/', (req, res) => {
  res.json({ name: 'Digital Store API', version: '1.0.0', docs: `${env.appUrl}/docs` });
});

app.use(routes);

// Precisam ser os ÚLTIMOS: rota não encontrada e tratamento de erros
app.use(notFound);
app.use(errorHandler);

module.exports = app;
