/**
 * Documentação da API no padrão OpenAPI 3 (Swagger).
 * Acesse em http://localhost:3000/docs para testar os endpoints pelo navegador.
 */
const env = require('../config/env');

/* ---------- Helpers para não repetir as mesmas respostas ---------- */
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ 'application/json': { schema } });
const errorResponse = (description) => ({ description, content: json(ref('Error')) });

const responses = {
  noContent: { description: 'Sucesso, sem corpo de resposta.' },
  badRequest: errorResponse('Dados da requisição inválidos.'),
  unauthorized: errorResponse('Token não enviado, inválido ou expirado.'),
  forbidden: errorResponse('Sem permissão para esta ação.'),
  notFound: errorResponse('Recurso não encontrado.'),
};

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
};

const query = (name, description, schema = { type: 'string' }, example) => ({
  name,
  in: 'query',
  required: false,
  description,
  schema,
  ...(example !== undefined && { example }),
});

const paginationParams = [
  query('limit', 'Itens por página. Use -1 para trazer todos.', { type: 'integer', default: 12 }),
  query('page', 'Página (ignorada quando limit=-1).', { type: 'integer', default: 1 }),
];

const secured = [{ bearerAuth: [] }];

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Digital Store API',
    version: '1.0.0',
    description:
      'API REST da Digital Store: usuários, categorias e produtos.\n\n' +
      '**Como autenticar:** gere um token em `POST /v1/user/token` e clique em **Authorize** ' +
      '(cadeado) para enviar `Authorization: Bearer <token>` nas rotas protegidas.\n\n' +
      'Usuário de exemplo (após rodar os seeders): `admin@digitalstore.com` / `123@123`.',
  },
  servers: [{ url: env.appUrl }],
  tags: [
    { name: 'Usuários', description: 'Cadastro, consulta, atualização, exclusão e login (token JWT).' },
    { name: 'Categorias', description: 'CRUD de categorias.' },
    { name: 'Produtos', description: 'CRUD de produtos com imagens, opções e categorias.' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Dados da requisição inválidos.' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'email' },
                message: { type: 'string', example: 'E-mail inválido.' },
              },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          firstname: { type: 'string', example: 'user firstname' },
          surname: { type: 'string', example: 'user surname' },
          email: { type: 'string', example: 'user@mail.com' },
        },
      },
      UserCreate: {
        type: 'object',
        required: ['firstname', 'surname', 'email', 'password', 'confirmPassword'],
        properties: {
          firstname: { type: 'string', example: 'user firstname' },
          surname: { type: 'string', example: 'user surname' },
          email: { type: 'string', format: 'email', example: 'user@mail.com' },
          password: { type: 'string', minLength: 6, example: '123@123' },
          confirmPassword: { type: 'string', example: '123@123' },
        },
      },
      UserUpdate: {
        type: 'object',
        properties: {
          firstname: { type: 'string', example: 'user firstname' },
          surname: { type: 'string', example: 'user surname' },
          email: { type: 'string', format: 'email', example: 'user@mail.com' },
        },
      },
      TokenRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'admin@digitalstore.com' },
          password: { type: 'string', example: '123@123' },
        },
      },
      Category: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Shoes' },
          slug: { type: 'string', example: 'shoes' },
          use_in_menu: { type: 'boolean', example: true },
        },
      },
      CategoryInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'Shoes' },
          slug: { type: 'string', example: 'shoes', description: 'Opcional: gerado a partir do nome.' },
          use_in_menu: { type: 'boolean', example: true },
        },
      },
      ProductImage: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          content: { type: 'string', example: 'http://localhost:3000/media/products/1/imagem.png' },
        },
      },
      ProductOption: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          title: { type: 'string', example: 'Tamanho' },
          shape: { type: 'string', enum: ['square', 'circle'], example: 'square' },
          radius: { type: 'integer', example: 4 },
          type: { type: 'string', enum: ['text', 'color'], example: 'text' },
          values: { type: 'array', items: { type: 'string' }, example: ['P', 'M', 'G'] },
        },
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          enabled: { type: 'boolean', example: true },
          name: { type: 'string', example: 'Produto 01' },
          slug: { type: 'string', example: 'produto-01' },
          use_in_menu: { type: 'boolean', example: false },
          stock: { type: 'integer', example: 10 },
          description: { type: 'string', example: 'Descrição do produto 01' },
          price: { type: 'number', example: 119.9 },
          price_with_discount: { type: 'number', example: 99.9 },
          category_ids: { type: 'array', items: { type: 'integer' }, example: [1, 6] },
          images: { type: 'array', items: ref('ProductImage') },
          options: { type: 'array', items: ref('ProductOption') },
        },
      },
      ProductCreate: {
        type: 'object',
        required: ['name', 'price'],
        properties: {
          enabled: { type: 'boolean', example: true },
          name: { type: 'string', example: 'Produto 01' },
          slug: { type: 'string', example: 'produto-01' },
          use_in_menu: { type: 'boolean', example: false },
          stock: { type: 'integer', example: 10 },
          description: { type: 'string', example: 'Descrição do produto 01' },
          price: { type: 'number', example: 119.9 },
          price_with_discount: { type: 'number', example: 99.9, description: '0 = sem desconto (padrão).' },
          category_ids: { type: 'array', items: { type: 'integer' }, example: [1, 6] },
          images: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', example: 'image/png' },
                content: { type: 'string', description: 'Imagem em base64 (PNG, JPG, GIF ou WEBP, até 5 MB).' },
              },
            },
          },
          options: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string', example: 'Tamanho' },
                shape: { type: 'string', enum: ['square', 'circle'] },
                radius: { oneOf: [{ type: 'integer' }, { type: 'string' }], example: '4px' },
                type: { type: 'string', enum: ['text', 'color'] },
                values: { type: 'array', items: { type: 'string' }, example: ['39', '40', '41'] },
              },
            },
          },
        },
      },
      ProductUpdate: {
        type: 'object',
        description:
          'Todos os campos são opcionais. Em `images` e `options`: `{ "id": 2, "deleted": true }` remove, ' +
          '`{ "id": 2, ... }` altera e um item sem `id` é criado. `category_ids` substitui a lista inteira.',
        properties: {
          name: { type: 'string', example: 'Produto 01 atualizado' },
          price: { type: 'number', example: 49.9 },
          price_with_discount: { type: 'number', example: 0 },
          category_ids: { type: 'array', items: { type: 'integer' }, example: [1] },
          images: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'integer' },
                deleted: { type: 'boolean' },
                type: { type: 'string' },
                content: { type: 'string' },
              },
            },
          },
          options: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'integer' },
                deleted: { type: 'boolean' },
                title: { type: 'string' },
                shape: { type: 'string', enum: ['square', 'circle'] },
                radius: { oneOf: [{ type: 'integer' }, { type: 'string' }] },
                type: { type: 'string', enum: ['text', 'color'] },
                values: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      },
      Paginated: {
        type: 'object',
        properties: {
          total: { type: 'integer', example: 10 },
          limit: { type: 'integer', example: 12 },
          page: { type: 'integer', example: 1 },
        },
      },
    },
  },
  paths: {
    /* ------------------------------ Usuários ------------------------------ */
    '/v1/user/token': {
      post: {
        tags: ['Usuários'],
        summary: 'Gera o token JWT (login)',
        requestBody: { required: true, content: json(ref('TokenRequest')) },
        responses: {
          200: {
            description: 'Token gerado.',
            content: json({ type: 'object', properties: { token: { type: 'string' } } }),
          },
          400: errorResponse('Dados inválidos ou e-mail/senha incorretos.'),
        },
      },
    },
    '/v1/user': {
      post: {
        tags: ['Usuários'],
        summary: 'Cadastra um usuário',
        requestBody: { required: true, content: json(ref('UserCreate')) },
        responses: {
          201: { description: 'Usuário criado.', content: json(ref('User')) },
          400: responses.badRequest,
        },
      },
    },
    '/v1/user/{id}': {
      get: {
        tags: ['Usuários'],
        summary: 'Busca um usuário pelo ID',
        parameters: [idParam],
        responses: {
          200: { description: 'Usuário encontrado.', content: json(ref('User')) },
          400: responses.badRequest,
          404: responses.notFound,
        },
      },
      put: {
        tags: ['Usuários'],
        summary: 'Atualiza o próprio usuário',
        security: secured,
        parameters: [idParam],
        requestBody: { required: true, content: json(ref('UserUpdate')) },
        responses: {
          204: responses.noContent,
          400: responses.badRequest,
          401: responses.unauthorized,
          403: responses.forbidden,
          404: responses.notFound,
        },
      },
      delete: {
        tags: ['Usuários'],
        summary: 'Exclui o próprio usuário',
        security: secured,
        parameters: [idParam],
        responses: {
          204: responses.noContent,
          401: responses.unauthorized,
          403: responses.forbidden,
          404: responses.notFound,
        },
      },
    },

    /* ----------------------------- Categorias ----------------------------- */
    '/v1/category/search': {
      get: {
        tags: ['Categorias'],
        summary: 'Lista categorias com paginação e filtros',
        parameters: [
          ...paginationParams,
          query('fields', 'Campos a retornar, separados por vírgula.', { type: 'string' }, 'name,slug'),
          query('use_in_menu', 'Filtra pelas categorias do menu.', { type: 'boolean' }),
        ],
        responses: {
          200: {
            description: 'Lista paginada.',
            content: json({
              allOf: [
                ref('Paginated'),
                { type: 'object', properties: { data: { type: 'array', items: ref('Category') } } },
              ],
            }),
          },
          400: responses.badRequest,
        },
      },
    },
    '/v1/category': {
      post: {
        tags: ['Categorias'],
        summary: 'Cadastra uma categoria',
        security: secured,
        requestBody: { required: true, content: json(ref('CategoryInput')) },
        responses: {
          201: { description: 'Categoria criada.', content: json(ref('Category')) },
          400: responses.badRequest,
          401: responses.unauthorized,
        },
      },
    },
    '/v1/category/{id}': {
      get: {
        tags: ['Categorias'],
        summary: 'Busca uma categoria pelo ID',
        parameters: [idParam],
        responses: {
          200: { description: 'Categoria encontrada.', content: json(ref('Category')) },
          400: responses.badRequest,
          404: responses.notFound,
        },
      },
      put: {
        tags: ['Categorias'],
        summary: 'Atualiza uma categoria',
        security: secured,
        parameters: [idParam],
        requestBody: { required: true, content: json(ref('CategoryInput')) },
        responses: {
          204: responses.noContent,
          400: responses.badRequest,
          401: responses.unauthorized,
          404: responses.notFound,
        },
      },
      delete: {
        tags: ['Categorias'],
        summary: 'Exclui uma categoria',
        security: secured,
        parameters: [idParam],
        responses: {
          204: responses.noContent,
          401: responses.unauthorized,
          404: responses.notFound,
        },
      },
    },

    /* ------------------------------ Produtos ------------------------------ */
    '/v1/product/search': {
      get: {
        tags: ['Produtos'],
        summary: 'Lista produtos com paginação e filtros',
        parameters: [
          ...paginationParams,
          query('fields', 'Campos a retornar, separados por vírgula.', { type: 'string' }, 'name,images,price'),
          query('match', 'Termo buscado no nome ou na descrição.', { type: 'string' }, 'Jordan'),
          query('category_ids', 'IDs de categorias separados por vírgula.', { type: 'string' }, '1,6'),
          query('price-range', 'Faixa de preço (campo price) no formato min-max.', { type: 'string' }, '100-500'),
          {
            name: 'option',
            in: 'query',
            required: false,
            style: 'deepObject',
            explode: true,
            description:
              'Filtra pelos valores das opções. A chave é o id da opção ou o título. ' +
              'Ex.: `option[Tamanho]=40,41` ou `option[45]=GG,PP`.',
            schema: { type: 'object', additionalProperties: { type: 'string' } },
          },
        ],
        responses: {
          200: {
            description: 'Lista paginada.',
            content: json({
              allOf: [
                ref('Paginated'),
                { type: 'object', properties: { data: { type: 'array', items: ref('Product') } } },
              ],
            }),
          },
          400: responses.badRequest,
        },
      },
    },
    '/v1/product': {
      post: {
        tags: ['Produtos'],
        summary: 'Cadastra um produto',
        security: secured,
        requestBody: { required: true, content: json(ref('ProductCreate')) },
        responses: {
          201: { description: 'Produto criado.', content: json(ref('Product')) },
          400: responses.badRequest,
          401: responses.unauthorized,
        },
      },
    },
    '/v1/product/{id}': {
      get: {
        tags: ['Produtos'],
        summary: 'Busca um produto pelo ID',
        parameters: [idParam],
        responses: {
          200: { description: 'Produto encontrado.', content: json(ref('Product')) },
          400: responses.badRequest,
          404: responses.notFound,
        },
      },
      put: {
        tags: ['Produtos'],
        summary: 'Atualiza um produto',
        security: secured,
        parameters: [idParam],
        requestBody: { required: true, content: json(ref('ProductUpdate')) },
        responses: {
          204: responses.noContent,
          400: responses.badRequest,
          401: responses.unauthorized,
          404: responses.notFound,
        },
      },
      delete: {
        tags: ['Produtos'],
        summary: 'Exclui um produto',
        security: secured,
        parameters: [idParam],
        responses: {
          204: responses.noContent,
          401: responses.unauthorized,
          404: responses.notFound,
        },
      },
    },
  },
};
