/**
 * Controllers: recebem a requisição HTTP, chamam o service e montam a resposta.
 * Não têm regra de negócio nem try/catch: erros vão para o errorHandler.
 */
const userService = require('../services/userService');

async function getById(req, res) {
  const user = await userService.findById(req.validated.params.id);
  res.status(200).json(user.toPublicJSON());
}

async function create(req, res) {
  const user = await userService.create(req.validated.body);
  res.status(201).json(user);
}

async function update(req, res) {
  await userService.update(req.validated.params.id, req.validated.body);
  res.status(204).end(); // 204 = sucesso sem corpo de resposta
}

async function remove(req, res) {
  await userService.remove(req.validated.params.id);
  res.status(204).end();
}

async function token(req, res) {
  const result = await userService.generateToken(req.validated.body);
  res.status(200).json(result);
}

module.exports = { getById, create, update, remove, token };
