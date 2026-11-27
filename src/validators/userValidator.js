const { z, notEmpty, NOT_EMPTY_MESSAGE } = require('./common');

const nameSchema = z.string().trim().min(1).max(255);
const emailSchema = z.string().trim().toLowerCase().email().max(255);

/** POST /v1/user */
const createUserSchema = z
  .object({
    firstname: nameSchema,
    surname: nameSchema,
    email: emailSchema,
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.').max(72),
    confirmPassword: z.string(),
  })
  // refine = regra que envolve mais de um campo
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não conferem.',
    path: ['confirmPassword'],
  });

/** PUT /v1/user/:id (todos opcionais, mas pelo menos um) */
const updateUserSchema = z
  .object({
    firstname: nameSchema.optional(),
    surname: nameSchema.optional(),
    email: emailSchema.optional(),
  })
  .refine(notEmpty, NOT_EMPTY_MESSAGE);

/** POST /v1/user/token */
const tokenSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

module.exports = { createUserSchema, updateUserSchema, tokenSchema };
