/**
 * Regras de negócio de produtos: busca com filtros, criação e atualização
 * com imagens, opções e categorias.
 */
const { Op } = require('sequelize');
const {
  sequelize,
  Product,
  ProductImage,
  ProductOption,
  ProductCategory,
  Category,
} = require('../models');
const AppError = require('../utils/AppError');
const slugify = require('../utils/slugify');
const {
  isUrl,
  decodeImage,
  saveProductImage,
  deleteImages,
  deleteProductFolder,
  toPublicUrl,
} = require('../utils/imageStorage');

// Colunas da tabela products (category_ids, images e options vêm de outras tabelas).
const PRODUCT_COLUMNS = [
  'id',
  'enabled',
  'name',
  'slug',
  'use_in_menu',
  'stock',
  'description',
  'price',
  'price_with_discount',
];

/* ------------------------------------------------------------------ */
/* Funções auxiliares                                                  */
/* ------------------------------------------------------------------ */

/**
 * Monta os "includes" (relacionamentos) apenas para os campos pedidos.
 * `separate: true` faz o Sequelize buscar cada relacionamento em UMA consulta
 * extra com `WHERE product_id IN (...)`, em vez de um JOIN que multiplicaria
 * as linhas e atrapalharia a paginação.
 */
function buildIncludes(fields) {
  const wants = (field) => !fields || fields.includes(field);
  const includes = [];

  if (wants('category_ids')) {
    includes.push({
      model: ProductCategory,
      as: 'categoryLinks',
      attributes: ['product_id', 'category_id'],
      separate: true,
    });
  }
  if (wants('images')) {
    includes.push({
      model: ProductImage,
      as: 'images',
      attributes: ['id', 'product_id', 'path'],
      separate: true,
      order: [['id', 'ASC']],
    });
  }
  if (wants('options')) {
    includes.push({
      model: ProductOption,
      as: 'options',
      separate: true,
      order: [['id', 'ASC']],
    });
  }
  return includes;
}

/** Converte o produto do banco para o formato da API. */
function formatProduct(product, fields) {
  const data = {};
  PRODUCT_COLUMNS.forEach((column) => {
    if (product[column] !== undefined) data[column] = product[column];
  });

  if (product.categoryLinks) {
    data.category_ids = product.categoryLinks.map((link) => link.category_id);
  }
  if (product.images) {
    data.images = product.images.map((image) => ({ id: image.id, content: toPublicUrl(image.path) }));
  }
  if (product.options) {
    data.options = product.options.map((option) => option.toPublicJSON());
  }

  if (!fields) return data;

  // Com ?fields, devolve só o que foi pedido (o id sempre vem junto).
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => key === 'id' || fields.includes(key)),
  );
}

/** Transforma a opção recebida na API em linha da tabela product_options. */
function toOptionRow(option) {
  const row = {};
  if (option.title !== undefined) row.title = option.title;
  if (option.shape !== undefined) row.shape = option.shape;
  if (option.radius !== undefined) row.radius = option.radius;
  if (option.type !== undefined) row.type = option.type;
  if (option.values !== undefined) row.values = option.values.join(',');
  return row;
}

async function ensureSlugAvailable(slug, ignoreId) {
  const where = { slug };
  if (ignoreId) where.id = { [Op.ne]: ignoreId };

  const exists = await Product.findOne({ where, attributes: ['id'] });
  if (exists) {
    throw AppError.badRequest('Já existe um produto com este slug.', [
      { field: 'slug', message: 'Slug já está em uso.' },
    ]);
  }
}

/** Confere se todos os category_ids existem (UMA consulta para todos). */
async function ensureCategoriesExist(categoryIds) {
  if (!categoryIds?.length) return;

  const found = await Category.findAll({ where: { id: categoryIds }, attributes: ['id'], raw: true });
  const foundIds = new Set(found.map((category) => category.id));
  const missing = categoryIds.filter((id) => !foundIds.has(id));

  if (missing.length) {
    throw AppError.badRequest(`Categoria(s) não encontrada(s): ${missing.join(', ')}.`, [
      { field: 'category_ids', message: `IDs inexistentes: ${missing.join(', ')}.` },
    ]);
  }
}

/** Valida as imagens em base64 ANTES de abrir a transação (falha rápido). */
function assertValidImages(images = []) {
  images.forEach((image) => {
    if (image.content && !isUrl(image.content)) decodeImage(image.content);
  });
}

/**
 * Monta o filtro de opções: o valor precisa estar na lista separada por vírgula.
 * Ex.: values = "P,M,G" combina com "M" (meio), "P" (início) e "G" (fim).
 */
function optionValueConditions(value) {
  return [
    { values: value },
    { values: { [Op.like]: `${value},%` } },
    { values: { [Op.like]: `%,${value}` } },
    { values: { [Op.like]: `%,${value},%` } },
  ];
}

/** Interseção de vários conjuntos de ids (o produto precisa passar em TODOS os filtros). */
function intersect(sets) {
  return sets.reduce((result, current) => new Set([...result].filter((id) => current.has(id))));
}

/* ------------------------------------------------------------------ */
/* Operações                                                           */
/* ------------------------------------------------------------------ */

/**
 * GET /v1/product/search
 * Filtros: match, category_ids, price-range e option[...].
 */
async function search({ limit, page, fields, match, categoryIds, priceRange, optionFilters }) {
  const where = {};

  if (match) {
    where[Op.or] = [
      { name: { [Op.like]: `%${match}%` } },
      { description: { [Op.like]: `%${match}%` } },
    ];
  }

  if (priceRange) {
    where.price = { [Op.between]: [priceRange.min, priceRange.max] };
  }

  // Filtros em outras tabelas: descobrimos os ids dos produtos que passam
  // em cada filtro (consultas pequenas e indexadas) e cruzamos os resultados.
  const idSets = [];

  if (categoryIds?.length) {
    const links = await ProductCategory.findAll({
      where: { category_id: categoryIds },
      attributes: ['product_id'],
      raw: true,
    });
    idSets.push(new Set(links.map((link) => link.product_id)));
  }

  for (const [key, values] of Object.entries(optionFilters)) {
    // A chave pode ser o id da opção (option[45]) ou o título (option[Tamanho]).
    const optionWhere = /^\d+$/.test(key) ? { id: Number(key) } : { title: key };
    if (values.length) optionWhere[Op.or] = values.flatMap(optionValueConditions);

    const rows = await ProductOption.findAll({ where: optionWhere, attributes: ['product_id'], raw: true });
    idSets.push(new Set(rows.map((row) => row.product_id)));
  }

  if (idSets.length) {
    where.id = { [Op.in]: [...intersect(idSets)] };
  }

  const columns = fields
    ? PRODUCT_COLUMNS.filter((column) => column === 'id' || fields.includes(column))
    : PRODUCT_COLUMNS;

  const query = {
    where,
    attributes: columns,
    include: buildIncludes(fields),
    order: [['id', 'ASC']],
  };

  if (limit !== -1) {
    query.limit = limit;
    query.offset = (page - 1) * limit;
  }

  // Duas consultas em paralelo: o total (para a paginação) e os itens da página.
  const [total, products] = await Promise.all([Product.count({ where }), Product.findAll(query)]);

  return {
    data: products.map((product) => formatProduct(product, fields)),
    total,
    limit,
    page,
  };
}

async function findById(id) {
  const product = await Product.findByPk(id, {
    attributes: PRODUCT_COLUMNS,
    include: buildIncludes(),
  });
  if (!product) {
    throw AppError.notFound('Produto não encontrado.');
  }
  return formatProduct(product);
}

/**
 * POST /v1/product
 * Tudo acontece dentro de uma TRANSAÇÃO: se qualquer passo falhar
 * (ex.: uma opção inválida), nada é salvo no banco.
 */
async function create(data) {
  const { category_ids: categoryIds = [], images = [], options = [], ...productData } = data;

  productData.slug = productData.slug ?? slugify(productData.name);
  if (!productData.slug) {
    throw AppError.badRequest('Não foi possível gerar um slug a partir do nome. Envie o campo slug.');
  }

  await ensureSlugAvailable(productData.slug);
  await ensureCategoriesExist(categoryIds);
  assertValidImages(images);

  const savedFiles = [];
  try {
    const productId = await sequelize.transaction(async (transaction) => {
      const product = await Product.create(productData, { transaction });

      if (categoryIds.length) {
        await ProductCategory.bulkCreate(
          categoryIds.map((categoryId) => ({ product_id: product.id, category_id: categoryId })),
          { transaction },
        );
      }

      for (const image of images) {
        const path = isUrl(image.content) ? image.content : await saveProductImage(product.id, image.content);
        if (!isUrl(image.content)) savedFiles.push(path);
        await ProductImage.create({ product_id: product.id, path, enabled: true }, { transaction });
      }

      if (options.length) {
        await ProductOption.bulkCreate(
          options.map((option) => ({ product_id: product.id, ...toOptionRow(option) })),
          { transaction },
        );
      }

      return product.id;
    });

    return findById(productId);
  } catch (error) {
    // A transação desfez o banco; aqui desfazemos os arquivos já gravados.
    await deleteImages(savedFiles);
    throw error;
  }
}

/**
 * PUT /v1/product/:id
 * - Campos simples: atualiza só o que foi enviado.
 * - category_ids: substitui a lista inteira.
 * - images/options: { id, deleted: true } remove; { id, ... } altera; sem id cria.
 */
async function update(id, data) {
  const product = await Product.findByPk(id);
  if (!product) {
    throw AppError.notFound('Produto não encontrado.');
  }

  const { category_ids: categoryIds, images, options, ...productData } = data;

  if (productData.slug && productData.slug !== product.slug) {
    await ensureSlugAvailable(productData.slug, id);
  }

  // A regra de preço considera o valor final (o enviado ou o que já estava salvo).
  const finalPrice = productData.price ?? product.price;
  const finalDiscount = productData.price_with_discount ?? product.price_with_discount;
  if (finalDiscount > finalPrice) {
    throw AppError.badRequest('price_with_discount não pode ser maior que price.', [
      { field: 'price_with_discount', message: 'Maior que o preço do produto.' },
    ]);
  }

  if (categoryIds) await ensureCategoriesExist(categoryIds);

  // Carrega as imagens/opções atuais para validar os ids enviados.
  const currentImages = images ? await ProductImage.findAll({ where: { product_id: id } }) : [];
  const currentOptions = options ? await ProductOption.findAll({ where: { product_id: id } }) : [];
  const imagesById = new Map(currentImages.map((image) => [image.id, image]));
  const optionsById = new Map(currentOptions.map((option) => [option.id, option]));

  images?.forEach((image) => {
    if (image.id && !imagesById.has(image.id)) {
      throw AppError.badRequest(`A imagem ${image.id} não pertence a este produto.`);
    }
  });
  options?.forEach((option) => {
    if (option.id && !optionsById.has(option.id)) {
      throw AppError.badRequest(`A opção ${option.id} não pertence a este produto.`);
    }
  });
  assertValidImages(images);

  const newFiles = []; // gravados agora (apagar se der erro)
  const oldFiles = []; // substituídos/removidos (apagar só se der certo)

  try {
    await sequelize.transaction(async (transaction) => {
      if (Object.keys(productData).length) {
        await product.update(productData, { transaction });
      }

      if (categoryIds) {
        await ProductCategory.destroy({ where: { product_id: id }, transaction });
        await ProductCategory.bulkCreate(
          categoryIds.map((categoryId) => ({ product_id: id, category_id: categoryId })),
          { transaction },
        );
      }

      for (const image of images ?? []) {
        const current = image.id ? imagesById.get(image.id) : null;

        if (current && image.deleted) {
          await current.destroy({ transaction });
          oldFiles.push(current.path);
        } else if (current && !isUrl(image.content)) {
          // base64 em uma imagem existente: substitui o arquivo
          const path = await saveProductImage(id, image.content);
          newFiles.push(path);
          oldFiles.push(current.path);
          await current.update({ path }, { transaction });
        } else if (!current) {
          // sem id: imagem nova
          const path = isUrl(image.content) ? image.content : await saveProductImage(id, image.content);
          if (!isUrl(image.content)) newFiles.push(path);
          await ProductImage.create({ product_id: id, path, enabled: true }, { transaction });
        }
        // { id, content: "https://..." } -> mantém a imagem como está
      }

      for (const option of options ?? []) {
        const current = option.id ? optionsById.get(option.id) : null;

        if (current && option.deleted) {
          await current.destroy({ transaction });
        } else if (current) {
          await current.update(toOptionRow(option), { transaction });
        } else {
          await ProductOption.create({ product_id: id, ...toOptionRow(option) }, { transaction });
        }
      }
    });
  } catch (error) {
    await deleteImages(newFiles);
    throw error;
  }

  await deleteImages(oldFiles);
}

/** DELETE /v1/product/:id */
async function remove(id) {
  const product = await Product.findByPk(id, { attributes: ['id'] });
  if (!product) {
    throw AppError.notFound('Produto não encontrado.');
  }

  // Imagens, opções e ligações com categorias são apagadas pelo ON DELETE CASCADE.
  await product.destroy();
  await deleteProductFolder(id);
}

module.exports = { search, findById, create, update, remove };
