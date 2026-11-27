const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const AppError = require('../utils/AppError');

/**
 * Autenticação: confere o cabeçalho `Authorization: Bearer <token>`.
 * Se o token for válido, coloca o usuário logado em `req.user`.
 * Caso contrário, responde 401 Unauthorized.
 */
async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header) {
    throw AppError.unauthorized('Token não enviado. Use o cabeçalho Authorization: Bearer <token>.');
  }

  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw AppError.unauthorized('Formato do token inválido. Use: Authorization: Bearer <token>.');
  }

  let payload;
  try {
    // verify confere a assinatura E a validade (expiração) do token.
    payload = jwt.verify(token, env.jwt.secret);
  } catch {
    throw AppError.unauthorized('Token inválido ou expirado.');
  }

  // Garante que o usuário do token ainda existe (pode ter sido apagado).
  const user = await User.findByPk(Number(payload.sub));
  if (!user) {
    throw AppError.unauthorized('O usuário deste token não existe mais.');
  }

  req.user = user;
  next();
}

/**
 * Autorização: um usuário só pode alterar ou apagar a PRÓPRIA conta.
 * Deve ser usado depois do `authenticate`.
 */
function authorizeSelf(req, res, next) {
  if (req.user.id !== Number(req.params.id)) {
    throw AppError.forbidden('Você só pode alterar ou excluir a sua própria conta.');
  }
  next();
}

module.exports = { authenticate, authorizeSelf };
