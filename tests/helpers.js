const fs = require('fs');
const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const { sequelize, User } = require('../src/models');

/** Imagem PNG de 1x1 pixel em base64 (usada nos testes de upload). */
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/** Recria todas as tabelas do zero (banco limpo para cada arquivo de teste). */
async function resetDatabase() {
  await sequelize.sync({ force: true });
}

async function closeDatabase() {
  await sequelize.close();
  fs.rmSync(env.mediaDir, { recursive: true, force: true });
}

let userCounter = 0;

/** Cria um usuário e já faz login, devolvendo o token JWT. */
async function createUserWithToken(overrides = {}) {
  userCounter += 1;
  const data = {
    firstname: 'Test',
    surname: 'User',
    email: `user${userCounter}-${Date.now()}@mail.com`,
    password: '123@123',
    ...overrides,
  };

  const user = await User.create(data);
  const response = await request(app)
    .post('/v1/user/token')
    .send({ email: data.email, password: data.password });

  return { user, token: response.body.token, password: data.password };
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { app, request, PNG_BASE64, resetDatabase, closeDatabase, createUserWithToken, auth };
