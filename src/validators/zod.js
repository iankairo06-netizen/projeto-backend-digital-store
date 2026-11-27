/**
 * Zod é a biblioteca de validação: descrevemos o formato esperado dos dados
 * (um "schema") e ela confere tudo, devolvendo erros claros.
 *
 * Aqui configuramos mensagens em português para os erros mais comuns.
 */
const { z } = require('zod');

const TYPE_NAMES = {
  string: 'texto',
  number: 'número',
  boolean: 'booleano (true/false)',
  array: 'lista',
  object: 'objeto',
};

z.setErrorMap((issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === 'undefined') return { message: 'Campo obrigatório.' };
      return { message: `Tipo inválido: esperado ${TYPE_NAMES[issue.expected] ?? issue.expected}.` };

    case z.ZodIssueCode.too_small:
      if (issue.type === 'string') {
        return {
          message: issue.minimum === 1 ? 'Não pode ser vazio.' : `Deve ter pelo menos ${issue.minimum} caracteres.`,
        };
      }
      if (issue.type === 'array') return { message: `Deve ter pelo menos ${issue.minimum} item(ns).` };
      return { message: `Deve ser maior ${issue.inclusive ? 'ou igual a' : 'que'} ${issue.minimum}.` };

    case z.ZodIssueCode.too_big:
      if (issue.type === 'string') return { message: `Deve ter no máximo ${issue.maximum} caracteres.` };
      if (issue.type === 'array') return { message: `Deve ter no máximo ${issue.maximum} item(ns).` };
      return { message: `Deve ser menor ${issue.inclusive ? 'ou igual a' : 'que'} ${issue.maximum}.` };

    case z.ZodIssueCode.invalid_string:
      if (issue.validation === 'email') return { message: 'E-mail inválido.' };
      return { message: 'Formato inválido.' };

    case z.ZodIssueCode.invalid_enum_value:
      return { message: `Valor inválido. Use: ${issue.options.join(', ')}.` };

    default:
      return { message: ctx.defaultError };
  }
});

module.exports = { z };
