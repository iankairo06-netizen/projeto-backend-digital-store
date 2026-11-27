const { Router } = require('express');
const productController = require('../controllers/productController');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { idParamSchema } = require('../validators/common');
const {
  searchProductSchema,
  createProductSchema,
  updateProductSchema,
} = require('../validators/productValidator');

const router = Router();

router.get('/search', validate({ query: searchProductSchema }), productController.search);
router.get('/:id', validate({ params: idParamSchema }), productController.getById);

router.post('/', authenticate, validate({ body: createProductSchema }), productController.create);
router.put(
  '/:id',
  authenticate,
  validate({ params: idParamSchema, body: updateProductSchema }),
  productController.update,
);
router.delete('/:id', authenticate, validate({ params: idParamSchema }), productController.remove);

module.exports = router;
