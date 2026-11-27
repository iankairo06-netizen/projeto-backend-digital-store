const { Router } = require('express');
const userRoutes = require('./userRoutes');
const categoryRoutes = require('./categoryRoutes');
const productRoutes = require('./productRoutes');

/**
 * Agrupa todas as rotas da versão 1 da API.
 * Versionar (/v1) permite lançar uma /v2 no futuro sem quebrar quem já usa a v1.
 */
const router = Router();

router.use('/v1/user', userRoutes);
router.use('/v1/category', categoryRoutes);
router.use('/v1/product', productRoutes);

module.exports = router;
