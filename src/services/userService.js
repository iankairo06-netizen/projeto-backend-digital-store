/**
 * Regras de negócio de usuários.
 * Services não sabem nada de HTTP (req/res): recebem dados, aplicam regras,
 * falam com o banco e lançam AppError quando algo está errado.
 */
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const env = require('../config/env');
const { User } = require('../models');
const AppError = require('../utils/AppError');

async function findById(id) {
  const user = await User.findByPk(id);
  if (!user) {
    throw AppError.notFound('Usuário não encontrado.');
  }
  return user;
}

/** Garante que o e-mail não está em uso por OUTRO usuário. */
async function ensureEmailAvailable(email, ignoreUserId) {
  const where = { email };
  if (ignoreUserId) where.id = { [Op.ne]: ignoreUserId };

  const exists = await User.findOne({ where, attributes: ['id'] });
  if (exists) {
    throw AppError.badRequest('Este e-mail já está cadastrado.', [
      { field: 'email', message: 'E-mail já cadastrado.' },
    ]);
  }
}

async function create(data) {
  // confirmPassword só serve para validação; não vai para o banco.
  const { confirmPassword: _confirmPassword, ...userData } = data;
  await ensureEmailAvailable(userData.email);

  // A senha vira hash no hook beforeSave do model User.
  const user = await User.create(userData);
  return user.toPublicJSON();
}

async function update(id, data) {
  const user = await findById(id);
  if (data.email && data.email !== user.email) {
    await ensureEmailAvailable(data.email, id);
  }
  await user.update(data);
}

async function remove(id) {
  const user = await findById(id);
  await user.destroy();
}

/**
 * Login: confere e-mail e senha e devolve um token JWT.
 * Para não revelar quais e-mails existem, a mensagem é a mesma para
 * "e-mail não cadastrado" e "senha errada".
 */
async function generateToken({ email, password }) {
  const user = await User.scope('withPassword').findOne({ where: { email } });
  const isValid = user ? await user.checkPassword(password) : false;

  if (!isValid) {
    throw AppError.badRequest('E-mail ou senha inválidos.');
  }

  const token = jwt.sign({ email: user.email }, env.jwt.secret, {
    subject: String(user.id), // "sub" = id do usuário dono do token
    expiresIn: env.jwt.expiresIn,
  });

  return { token };
}

module.exports = { findById, create, update, remove, generateToken };
