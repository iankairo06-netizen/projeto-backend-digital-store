const { Router } = require('express');
const categoryController = require('../controllers/categoryController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { idParamSchema } = require('../validators/common');
const {
  searchCategorySchema,
  createCategorySchema,
  updateCategorySchema,
} = require('../validators/categoryValidator');

const router = Router();

// "/search" antes de "/:id" (mesmo motivo do "/token" em userRoutes).
router.get('/search', validate({ query: searchCategorySchema }), categoryController.search);
router.get('/:id', validate({ params: idParamSchema }), categoryController.getById);

// POST, PUT e DELETE exigem token (authenticate roda antes da validação:
// sem token, a resposta é 401 mesmo que o corpo esteja errado).
router.post('/', authenticate, validate({ body: createCategorySchema }), categoryController.create);
router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateCategorySchema }),
  categoryController.update,
);
router.delete('/:id', authenticate, validate({ params: idParamSchema }), categoryController.remove);

module.exports = router;
