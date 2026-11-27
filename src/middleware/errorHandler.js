const {
  UniqueConstraintError,
  ValidationError,
  ForeignKeyConstraintError,
} = require('sequelize');
const AppError = require('../utils/AppError');
const env = require('../config/env');

/**
 * Rota inexistente -> 404.
 */
function notFound(req, res) {
  res.status(404).json({ message: `Rota não encontrada: ${req.method} ${req.originalUrl}` });
}

/**
 * Tratamento CENTRALIZADO de erros.
 * O Express 5 envia para cá qualquer erro lançado (throw) nas rotas,
 * inclusive dentro de funções async. Assim os controllers ficam limpos,
 * sem try/catch repetido.
 *
 * Os 4 parâmetros são obrigatórios para o Express reconhecer como middleware de erro.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Erros previstos pela aplicação (404, 400, 401, 403...)
  if (err instanceof AppError) {
    return res.status(err.status).json({
      message: err.message,
      ...(err.details && { errors: err.details }),
    });
  }

  // JSON mal formatado no corpo da requisição
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON inválido no corpo da requisição.' });
  }

  // Corpo maior que o limite configurado no express.json()
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Corpo da requisição muito grande (limite de 10 MB).' });
  }

  // Valor que deveria ser único já existe (ex.: e-mail ou slug repetido)
  if (err instanceof UniqueConstraintError) {
    return res.status(400).json({
      message: 'Já existe um registro com este valor.',
      errors: err.errors.map((item) => ({ field: item.path, message: `${item.path} já está em uso.` })),
    });
  }

  // Chave estrangeira apontando para algo que não existe
  if (err instanceof ForeignKeyConstraintError) {
    return res.status(400).json({ message: 'Referência inválida: o registro relacionado não existe.' });
  }

  // Validações do próprio Sequelize (allowNull, etc.)
  if (err instanceof ValidationError) {
    return res.status(400).json({
      message: 'Dados inválidos.',
      errors: err.errors.map((item) => ({ field: item.path, message: item.message })),
    });
  }

  // Erro inesperado: registra no console e NÃO expõe detalhes internos ao cliente.
  console.error(err);
  return res.status(500).json({
    message: 'Erro interno do servidor.',
    ...(!env.isProduction && { detail: err.message }),
  });
}

module.exports = { notFound, errorHandler };
