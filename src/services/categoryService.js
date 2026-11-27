const { Op } = require('sequelize');
const { Category } = require('../models');
const AppError = require('../utils/AppError');
const slugify = require('../utils/slugify');
const { CATEGORY_FIELDS } = require('../validators/categoryValidator');

/** Converte a instância do Sequelize em objeto simples só com os campos públicos. */
function formatCategory(category) {
  return category.get({ plain: true });
}

async function findModelById(id) {
  const category = await Category.findByPk(id, { attributes: CATEGORY_FIELDS });
  if (!category) {
    throw AppError.notFound('Categoria não encontrada.');
  }
  return category;
}

async function ensureSlugAvailable(slug, ignoreId) {
  const where = { slug };
  if (ignoreId) where.id = { [Op.ne]: ignoreId };

  const exists = await Category.findOne({ where, attributes: ['id'] });
  if (exists) {
    throw AppError.badRequest('Já existe uma categoria com este slug.', [
      { field: 'slug', message: 'Slug já está em uso.' },
    ]);
  }
}

/**
 * GET /v1/category/search
 * A paginação é feita NO BANCO (LIMIT/OFFSET): só os itens da página são buscados.
 */
async function search({ limit, page, fields, use_in_menu: useInMenu }) {
  const where = {};
  if (useInMenu !== undefined) where.use_in_menu = useInMenu;

  const query = {
    where,
    // Busca só as colunas pedidas em ?fields (o id sempre vem junto).
    attributes: fields ? [...new Set(['id', ...fields])] : CATEGORY_FIELDS,
    order: [['id', 'ASC']],
  };

  if (limit !== -1) {
    query.limit = limit;
    query.offset = (page - 1) * limit;
  }

  const { rows, count } = await Category.findAndCountAll(query);

  return {
    data: rows.map(formatCategory),
    total: count,
    limit,
    page,
  };
}

async function findById(id) {
  return formatCategory(await findModelById(id));
}

async function create(data) {
  const slug = data.slug ?? slugify(data.name);
  if (!slug) {
    throw AppError.badRequest('Não foi possível gerar um slug a partir do nome. Envie o campo slug.');
  }
  await ensureSlugAvailable(slug);

  const category = await Category.create({ ...data, slug });
  return formatCategory(await findModelById(category.id));
}

async function update(id, data) {
  const category = await findModelById(id);
  if (data.slug && data.slug !== category.slug) {
    await ensureSlugAvailable(data.slug, id);
  }
  await category.update(data);
}

async function remove(id) {
  const category = await findModelById(id);
  // As ligações em product_categories são removidas pelo ON DELETE CASCADE.
  await category.destroy();
}

module.exports = { search, findById, create, update, remove };
