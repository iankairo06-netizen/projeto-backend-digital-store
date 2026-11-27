const { z, slugSchema, paginationSchema, fieldsSchema, notEmpty, NOT_EMPTY_MESSAGE } = require('./common');

const PRODUCT_FIELDS = [
  'id',
  'enabled',
  'name',
  'slug',
  'use_in_menu',
  'stock',
  'description',
  'price',
  'price_with_discount',
  'category_ids',
  'images',
  'options',
];

/* ------------------------------------------------------------------ */
/* Busca: GET /v1/product/search                                       */
/* ------------------------------------------------------------------ */

/** "15,24" -> [15, 24] */
const idListSchema = z
  .string()
  .transform((value) => value.split(',').map((item) => item.trim()).filter(Boolean))
  .pipe(
    z.array(
      z.coerce
        .number({ invalid_type_error: 'category_ids deve conter apenas números separados por vírgula.' })
        .int()
        .positive(),
    ),
  );

/** "100-200" -> { min: 100, max: 200 } */
const priceRangeSchema = z
  .string()
  .regex(/^\d+(\.\d+)?-\d+(\.\d+)?$/, 'price-range deve estar no formato min-max (ex.: 100-200).')
  .transform((value) => {
    const [min, max] = value.split('-').map(Number);
    return { min, max };
  })
  .refine((range) => range.min <= range.max, 'No price-range, o valor mínimo deve ser menor ou igual ao máximo.');

/**
 * option[45]=GG,PP  -> { "45": ["GG", "PP"] }
 * A chave pode ser o id da opção (45) ou o título (option[Tamanho]=40,41).
 */
const optionFilterSchema = z
  .record(z.string(), z.string({ invalid_type_error: 'Use o formato option[id]=valor1,valor2.' }))
  .transform((record) =>
    Object.fromEntries(
      Object.entries(record).map(([key, value]) => [
        key,
        value.split(',').map((item) => item.trim()).filter(Boolean),
      ]),
    ),
  );

/**
 * A query string chega como { "option[45]": "GG,PP", "option[Tamanho]": "40" }.
 * Aqui juntamos essas chaves em um único objeto: { option: { "45": "GG,PP", "Tamanho": "40" } }.
 * (Fazemos isso manualmente porque parsers como o "qs" transformam option[5]
 * em array quando a chave é um número pequeno.)
 */
function groupOptionParams(query) {
  if (!query || typeof query !== 'object') return query;

  const result = {};
  const option = {};
  for (const [key, value] of Object.entries(query)) {
    const match = key.match(/^option\[(.+)\]$/);
    if (match) option[match[1]] = value;
    else result[key] = value;
  }
  if (Object.keys(option).length) result.option = option;
  return result;
}

const searchProductSchema = z
  .preprocess(
    groupOptionParams,
    z.object({
      ...paginationSchema,
      fields: fieldsSchema(PRODUCT_FIELDS),
      match: z.string().trim().min(1).optional(),
      category_ids: idListSchema.optional(),
      'price-range': priceRangeSchema.optional(),
      option: optionFilterSchema.optional(),
    }),
  )
  // renomeia para nomes mais fáceis de usar no service
  .transform(({ 'price-range': priceRange, category_ids: categoryIds, option, ...rest }) => ({
    ...rest,
    categoryIds,
    priceRange,
    optionFilters: option ?? {},
  }));

/* ------------------------------------------------------------------ */
/* Criação e atualização                                               */
/* ------------------------------------------------------------------ */

/** radius aceita número (4) ou texto com px ("4px") e vira número inteiro. */
const radiusSchema = z
  .union([z.number().int().min(0), z.string().regex(/^\d+(px)?$/, 'radius deve ser um número (ex.: 4 ou "4px").')])
  .transform((value) => (typeof value === 'number' ? value : parseInt(value, 10)));

/** Cada valor da opção: texto sem vírgula (a vírgula é o separador no banco). */
const optionValuesSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1)
      .refine((value) => !value.includes(','), 'Os valores da opção não podem conter vírgula.'),
  )
  .min(1);

/**
 * A documentação usa ora "value", ora "values" nas opções.
 * Aceitamos os dois e padronizamos para "values".
 */
const optionBaseSchema = z.object({
  id: z.number().int().positive().optional(),
  deleted: z.boolean().optional(),
  title: z.string().trim().min(1).max(255).optional(),
  shape: z.enum(['square', 'circle']).optional(),
  radius: radiusSchema.optional(),
  type: z.enum(['text', 'color']).optional(),
  values: optionValuesSchema.optional(),
  value: optionValuesSchema.optional(),
});

const normalizeOption = ({ value, values, ...rest }) => ({ ...rest, values: values ?? value });

/** Opção nova: precisa de título e valores. */
const createOptionSchema = optionBaseSchema
  .omit({ id: true, deleted: true })
  .transform(normalizeOption)
  .superRefine((option, ctx) => {
    if (!option.title) ctx.addIssue({ code: 'custom', path: ['title'], message: 'Campo obrigatório.' });
    if (!option.values) ctx.addIssue({ code: 'custom', path: ['values'], message: 'Campo obrigatório.' });
  });

/** Na atualização: {id, deleted:true} remove, {id, ...} altera e sem id cria. */
const updateOptionSchema = optionBaseSchema.transform(normalizeOption).superRefine((option, ctx) => {
  if (option.deleted && !option.id) {
    ctx.addIssue({ code: 'custom', path: ['id'], message: 'Informe o id da opção que deve ser removida.' });
  }
  if (!option.id) {
    if (!option.title) ctx.addIssue({ code: 'custom', path: ['title'], message: 'Campo obrigatório para nova opção.' });
    if (!option.values) ctx.addIssue({ code: 'custom', path: ['values'], message: 'Campo obrigatório para nova opção.' });
  }
});

/** Imagem nova: base64 (ou URL) em `content`. O `type` é opcional: o tipo real é detectado. */
const createImageSchema = z.object({
  type: z.string().optional(),
  content: z.string().min(1),
});

/** Na atualização: {id, deleted:true} remove, {id, content} troca e sem id cria. */
const updateImageSchema = z
  .object({
    id: z.number().int().positive().optional(),
    deleted: z.boolean().optional(),
    type: z.string().optional(),
    content: z.string().min(1).optional(),
  })
  .superRefine((image, ctx) => {
    if (image.deleted && !image.id) {
      ctx.addIssue({ code: 'custom', path: ['id'], message: 'Informe o id da imagem que deve ser removida.' });
    }
    if (!image.deleted && !image.content) {
      ctx.addIssue({ code: 'custom', path: ['content'], message: 'Envie o base64 da imagem em "content".' });
    }
  });

const productFields = {
  enabled: z.boolean(),
  name: z.string().trim().min(1).max(255),
  slug: slugSchema,
  use_in_menu: z.boolean(),
  stock: z.number().int().min(0),
  description: z.string().trim().max(255).nullable(),
  price: z.number().nonnegative(),
  price_with_discount: z.number().nonnegative(),
  category_ids: z.array(z.number().int().positive()).transform((ids) => [...new Set(ids)]),
};

/** POST /v1/product */
const createProductSchema = z
  .object({
    ...productFields,
    enabled: productFields.enabled.optional(),
    slug: productFields.slug.optional(),
    use_in_menu: productFields.use_in_menu.optional(),
    stock: productFields.stock.optional(),
    description: productFields.description.optional(),
    // 0 = sem desconto
    price_with_discount: productFields.price_with_discount.default(0),
    category_ids: productFields.category_ids.optional(),
    images: z.array(createImageSchema).max(10).optional(),
    options: z.array(createOptionSchema).optional(),
  })
  .refine((data) => data.price_with_discount <= data.price, {
    message: 'price_with_discount não pode ser maior que price.',
    path: ['price_with_discount'],
  });

/** PUT /v1/product/:id (todos opcionais, mas pelo menos um) */
const updateProductSchema = z
  .object({
    enabled: productFields.enabled.optional(),
    name: productFields.name.optional(),
    slug: productFields.slug.optional(),
    use_in_menu: productFields.use_in_menu.optional(),
    stock: productFields.stock.optional(),
    description: productFields.description.optional(),
    price: productFields.price.optional(),
    price_with_discount: productFields.price_with_discount.optional(),
    category_ids: productFields.category_ids.optional(),
    images: z.array(updateImageSchema).optional(),
    options: z.array(updateOptionSchema).optional(),
  })
  .refine(notEmpty, NOT_EMPTY_MESSAGE);

module.exports = {
  PRODUCT_FIELDS,
  searchProductSchema,
  createProductSchema,
  updateProductSchema,
};
