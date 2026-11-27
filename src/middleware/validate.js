const AppError = require('../utils/AppError');

/**
 * Middleware de validação.
 * Recebe schemas do Zod para params, query e/ou body e, se algo estiver errado,
 * responde 400 com a lista de erros. Se estiver tudo certo, guarda os dados
 * já convertidos e limpos em `req.validated` para o controller usar.
 *
 * @example router.post('/', validate({ body: createUserSchema }), controller.create)
 * @param {{ params?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, body?: import('zod').ZodTypeAny }} schemas
 */
function validate(schemas) {
  return (req, res, next) => {
    req.validated = req.validated ?? {};

    for (const key of ['params', 'query', 'body']) {
      const schema = schemas[key];
      if (!schema) continue;

      const result = schema.safeParse(req[key] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join('.') || key,
          message: issue.message,
        }));
        throw AppError.badRequest('Dados da requisição inválidos.', details);
      }

      req.validated[key] = result.data;
    }

    next();
  };
}

module.exports = validate;
