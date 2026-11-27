const { Router } = require('express');
const userController = require('../controllers/userController');
const validate = require('../middleware/validate');
const { authenticate, authorizeSelf } = require('../middleware/auth');
const { idParamSchema } = require('../validators/common');
const { createUserSchema, updateUserSchema, tokenSchema } = require('../validators/userValidator');

const router = Router();

// ATENÇÃO à ordem: "/token" precisa vir antes de "/:id",
// senão o Express entenderia "token" como um id.
router.post('/token', validate({ body: tokenSchema }), userController.token);

router.get('/:id', validate({ params: idParamSchema }), userController.getById);

// Cadastro é público (ainda não existe token para quem está se cadastrando).
router.post('/', validate({ body: createUserSchema }), userController.create);

// Alterar/excluir exige token E que o usuário seja o dono da conta.
router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateUserSchema }),
  authorizeSelf,
  userController.update,
);

router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  authorizeSelf,
  userController.remove,
);

module.exports = router;
