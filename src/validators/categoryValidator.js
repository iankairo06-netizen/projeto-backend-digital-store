const {
  z,
  slugSchema,
  paginationSchema,
  fieldsSchema,
  booleanQuerySchema,
  notEmpty,
  NOT_EMPTY_MESSAGE,
} = require('./common');

const CATEGORY_FIELDS = ['id', 'name', 'slug', 'use_in_menu'];

/** GET /v1/category/search */
const searchCategorySchema = z.object({
  ...paginationSchema,
  fields: fieldsSchema(CATEGORY_FIELDS),
  use_in_menu: booleanQuerySchema,
});

/** POST /v1/category (o slug é opcional: se não vier, é gerado a partir do nome) */
const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(255),
  slug: slugSchema.optional(),
  use_in_menu: z.boolean().optional(),
});

/** PUT /v1/category/:id */
const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    slug: slugSchema.optional(),
    use_in_menu: z.boolean().optional(),
  })
  .refine(notEmpty, NOT_EMPTY_MESSAGE);

module.exports = {
  CATEGORY_FIELDS,
  searchCategorySchema,
  createCategorySchema,
  updateCategorySchema,
};
