/**
 * Schemas reutilizados por mais de um recurso (id, paginação, slug...).
 */
const { z } = require('./zod');

/** :id da URL -> número inteiro positivo. */
const idParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'O id deve ser um número.' })
    .int('O id deve ser um número inteiro.')
    .positive('O id deve ser maior que zero.'),
});

/** Slug: letras minúsculas, números e hífens (ex.: "tenis-de-corrida"). */
const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug inválido: use letras minúsculas, números e hífens (ex.: "meu-produto").');

/**
 * Paginação comum às buscas.
 * - limit: itens por página (padrão 12). -1 = todos.
 * - page: página atual (padrão 1).
 */
const paginationSchema = {
  limit: z.coerce
    .number({ invalid_type_error: 'limit deve ser um número.' })
    .int('limit deve ser um número inteiro.')
    .refine((value) => value === -1 || value >= 1, 'limit deve ser -1 (todos) ou maior que 0.')
    .default(12),
  page: z.coerce
    .number({ invalid_type_error: 'page deve ser um número.' })
    .int('page deve ser um número inteiro.')
    .min(1, 'page deve ser maior ou igual a 1.')
    .default(1),
};

/**
 * Cria o schema do parâmetro ?fields=campo1,campo2 aceitando só os campos permitidos.
 * @param {string[]} allowedFields
 */
function fieldsSchema(allowedFields) {
  return z
    .string()
    .optional()
    .transform((value) =>
      value
        ? [...new Set(value.split(',').map((field) => field.trim()).filter(Boolean))]
        : undefined,
    )
    .superRefine((fields, ctx) => {
      const invalid = (fields ?? []).filter((field) => !allowedFields.includes(field));
      if (invalid.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Campo(s) inválido(s): ${invalid.join(', ')}. Permitidos: ${allowedFields.join(', ')}.`,
        });
      }
    });
}

/** Aceita "true"/"false" na query string e converte para booleano. */
const booleanQuerySchema = z
  .enum(['true', 'false', '1', '0'])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === 'true' || value === '1'));

/** Exige que o objeto tenha pelo menos um campo (usado nas atualizações). */
const notEmpty = (data) => Object.values(data).some((value) => value !== undefined);
const NOT_EMPTY_MESSAGE = 'Envie pelo menos um campo para atualizar.';

module.exports = {
  z,
  idParamSchema,
  slugSchema,
  paginationSchema,
  fieldsSchema,
  booleanQuerySchema,
  notEmpty,
  NOT_EMPTY_MESSAGE,
};
