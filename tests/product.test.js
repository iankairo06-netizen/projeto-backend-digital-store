const fs = require('fs');
const path = require('path');
const {
  app,
  request,
  PNG_BASE64,
  resetDatabase,
  closeDatabase,
  createUserWithToken,
  auth,
} = require('./helpers');
const env = require('../src/config/env');
const { Category, ProductImage, ProductOption, ProductCategory } = require('../src/models');

/** Payload no formato da documentação oficial. */
function productPayload(overrides = {}) {
  return {
    enabled: true,
    name: 'Produto 01',
    slug: 'produto-01',
    stock: 10,
    description: 'Descrição do produto 01',
    price: 119.9,
    price_with_discount: 99.9,
    category_ids: [1, 2],
    images: [
      { type: 'image/png', content: PNG_BASE64 },
      { type: 'image/png', content: `data:image/png;base64,${PNG_BASE64}` },
    ],
    options: [
      { title: 'Tamanho', shape: 'square', radius: '4px', type: 'text', value: ['P', 'M', 'G'] },
      { title: 'Cor', shape: 'circle', type: 'color', values: ['#000', '#333'] },
    ],
    ...overrides,
  };
}

/** Converte a URL pública da imagem no caminho do arquivo em disco. */
const fileFromUrl = (url) => path.join(env.mediaDir, url.replace(`${env.appUrl}/media/`, ''));

describe('Produtos', () => {
  let token;

  beforeAll(async () => {
    await resetDatabase();
    ({ token } = await createUserWithToken());
    await Category.bulkCreate([
      { name: 'Tênis', slug: 'tenis', use_in_menu: true },
      { name: 'Ofertas', slug: 'ofertas' },
      { name: 'Camisetas', slug: 'camisetas', use_in_menu: true },
    ]);
  });

  afterAll(closeDatabase);

  describe('POST /v1/product', () => {
    it('exige token (401)', async () => {
      const response = await request(app).post('/v1/product').send(productPayload());
      expect(response.status).toBe(401);
    });

    it('cria o produto com imagens, opções e categorias (201)', async () => {
      const response = await request(app).post('/v1/product').set(auth(token)).send(productPayload());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        id: 1,
        enabled: true,
        name: 'Produto 01',
        slug: 'produto-01',
        stock: 10,
        price: 119.9,
        price_with_discount: 99.9,
        category_ids: expect.arrayContaining([1, 2]),
      });

      // imagens: salvas em disco e devolvidas como URL
      expect(response.body.images).toHaveLength(2);
      response.body.images.forEach((image) => {
        expect(image.content).toMatch(/^http:\/\/localhost:3000\/media\/products\/1\/.+\.png$/);
        expect(fs.existsSync(fileFromUrl(image.content))).toBe(true);
      });

      // opções: "4px" vira 4 e "value"/"values" viram array em "values"
      expect(response.body.options).toEqual([
        { id: expect.any(Number), title: 'Tamanho', shape: 'square', radius: 4, type: 'text', values: ['P', 'M', 'G'] },
        { id: expect.any(Number), title: 'Cor', shape: 'circle', radius: 0, type: 'color', values: ['#000', '#333'] },
      ]);
    });

    it('recusa categoria inexistente (400) sem salvar nada', async () => {
      const response = await request(app)
        .post('/v1/product')
        .set(auth(token))
        .send(productPayload({ slug: 'produto-x', category_ids: [1, 999] }));

      expect(response.status).toBe(400);
      expect(response.body.message).toMatch(/999/);
    });

    it('recusa imagem que não é base64 de imagem válida (400)', async () => {
      const response = await request(app)
        .post('/v1/product')
        .set(auth(token))
        .send(productPayload({ slug: 'produto-y', images: [{ type: 'image/png', content: 'isso não é base64' }] }));
      expect(response.status).toBe(400);
    });

    it('recusa desconto maior que o preço (400)', async () => {
      const response = await request(app)
        .post('/v1/product')
        .set(auth(token))
        .send(productPayload({ slug: 'produto-z', price: 10, price_with_discount: 20 }));
      expect(response.status).toBe(400);
    });

    it('recusa slug repetido (400)', async () => {
      const response = await request(app).post('/v1/product').set(auth(token)).send(productPayload());
      expect(response.status).toBe(400);
    });
  });

  describe('GET /v1/product/:id', () => {
    it('retorna o produto completo (200)', async () => {
      const response = await request(app).get('/v1/product/1');
      expect(response.status).toBe(200);
      expect(Object.keys(response.body)).toEqual(
        expect.arrayContaining(['id', 'name', 'price', 'category_ids', 'images', 'options']),
      );
    });

    it('retorna 404 quando não existe', async () => {
      const response = await request(app).get('/v1/product/999');
      expect(response.status).toBe(404);
    });
  });

  describe('GET /v1/product/search', () => {
    beforeAll(async () => {
      const create = (data) => request(app).post('/v1/product').set(auth(token)).send(data);
      await create(
        productPayload({
          name: 'Tênis Nike Air',
          slug: 'tenis-nike-air',
          description: 'Para corrida',
          price: 300,
          price_with_discount: 250,
          category_ids: [1],
          images: [],
          options: [{ title: 'Tamanho', values: ['40', '41', '42'] }],
        }),
      );
      await create(
        productPayload({
          name: 'Camiseta Básica',
          slug: 'camiseta-basica',
          description: 'Algodão',
          price: 50,
          price_with_discount: 0,
          category_ids: [3],
          images: [],
          options: [{ title: 'Tamanho', values: ['PP', 'GG'] }],
        }),
      );
    });

    it('lista com paginação padrão', async () => {
      const response = await request(app).get('/v1/product/search');
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ total: 3, limit: 12, page: 1 });
      expect(response.body.data).toHaveLength(3);
    });

    it('filtra por termo no nome ou na descrição (match)', async () => {
      const byName = await request(app).get('/v1/product/search?match=Nike');
      const byDescription = await request(app).get('/v1/product/search?match=Algod');
      expect(byName.body.data.map((product) => product.slug)).toEqual(['tenis-nike-air']);
      expect(byDescription.body.data.map((product) => product.slug)).toEqual(['camiseta-basica']);
    });

    it('filtra por categorias (category_ids)', async () => {
      const response = await request(app).get('/v1/product/search?category_ids=3');
      expect(response.body.total).toBe(1);
      expect(response.body.data[0].slug).toBe('camiseta-basica');
    });

    it('filtra por faixa de preço (price-range)', async () => {
      const response = await request(app).get('/v1/product/search?price-range=100-350');
      expect(response.body.data.map((product) => product.slug).sort()).toEqual(['produto-01', 'tenis-nike-air']);
    });

    it('filtra por valor de opção (option[título] e option[id])', async () => {
      const byTitle = await request(app).get('/v1/product/search?option[Tamanho]=GG,XG');
      expect(byTitle.body.data.map((product) => product.slug)).toEqual(['camiseta-basica']);

      const option = await ProductOption.findOne({ where: { title: 'Tamanho', values: '40,41,42' } });
      const byId = await request(app).get(`/v1/product/search?option[${option.id}]=41`);
      expect(byId.body.data.map((product) => product.slug)).toEqual(['tenis-nike-air']);
    });

    it('combina filtros', async () => {
      const response = await request(app).get('/v1/product/search?category_ids=1&match=Produto');
      expect(response.body.data.map((product) => product.slug)).toEqual(['produto-01']);
    });

    it('limita os campos com fields', async () => {
      const response = await request(app).get('/v1/product/search?fields=name,images,price&limit=1');
      expect(Object.keys(response.body.data[0]).sort()).toEqual(['id', 'images', 'name', 'price']);
    });

    it('pagina e aceita limit=-1', async () => {
      const page2 = await request(app).get('/v1/product/search?limit=2&page=2');
      expect(page2.body.data).toHaveLength(1);
      const all = await request(app).get('/v1/product/search?limit=-1');
      expect(all.body.data).toHaveLength(3);
    });

    it('recusa parâmetros inválidos (400)', async () => {
      const response = await request(app).get('/v1/product/search?price-range=abc');
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /v1/product/:id', () => {
    it('exige token (401)', async () => {
      const response = await request(app).put('/v1/product/1').send({ name: 'X' });
      expect(response.status).toBe(401);
    });

    it('atualiza campos, imagens, opções e categorias (204)', async () => {
      const before = (await request(app).get('/v1/product/1')).body;
      const [firstImage, secondImage] = before.images;
      const [sizeOption, colorOption] = before.options;

      const response = await request(app)
        .put('/v1/product/1')
        .set(auth(token))
        .send({
          name: 'Produto 01 atualizado',
          slug: 'produto-01-atualizado',
          price: 49.9,
          price_with_discount: 0,
          category_ids: [3],
          images: [
            { type: 'image/png', content: PNG_BASE64 }, // nova
            { id: firstImage.id, deleted: true }, // remover
            { id: secondImage.id, content: secondImage.content }, // URL: mantém
          ],
          options: [
            { id: sizeOption.id, deleted: true },
            { id: colorOption.id, radius: '10px', value: ['42/43', '44/45'] },
            { title: 'Tipo', shape: 'square', type: 'text', values: ['100% algodão', '65% algodão'] },
          ],
        });

      expect(response.status).toBe(204);

      const after = (await request(app).get('/v1/product/1')).body;
      expect(after).toMatchObject({
        name: 'Produto 01 atualizado',
        slug: 'produto-01-atualizado',
        price: 49.9,
        price_with_discount: 0,
        category_ids: [3],
      });

      const imageIds = after.images.map((image) => image.id);
      expect(imageIds).not.toContain(firstImage.id);
      expect(imageIds).toContain(secondImage.id);
      expect(after.images).toHaveLength(2);
      expect(fs.existsSync(fileFromUrl(firstImage.content))).toBe(false);

      expect(after.options).toEqual([
        expect.objectContaining({ id: colorOption.id, radius: 10, values: ['42/43', '44/45'] }),
        expect.objectContaining({ title: 'Tipo', values: ['100% algodão', '65% algodão'] }),
      ]);
    });

    it('recusa imagem de outro produto (400)', async () => {
      const response = await request(app)
        .put('/v1/product/2')
        .set(auth(token))
        .send({ images: [{ id: 9999, deleted: true }] });
      expect(response.status).toBe(400);
    });

    it('retorna 404 quando não existe', async () => {
      const response = await request(app).put('/v1/product/999').set(auth(token)).send({ name: 'X' });
      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /v1/product/:id', () => {
    it('exige token (401)', async () => {
      const response = await request(app).delete('/v1/product/1');
      expect(response.status).toBe(401);
    });

    it('exclui o produto e tudo que depende dele (204)', async () => {
      const response = await request(app).delete('/v1/product/1').set(auth(token));
      expect(response.status).toBe(204);

      expect((await request(app).get('/v1/product/1')).status).toBe(404);
      expect(await ProductImage.count({ where: { product_id: 1 } })).toBe(0);
      expect(await ProductOption.count({ where: { product_id: 1 } })).toBe(0);
      expect(await ProductCategory.count({ where: { product_id: 1 } })).toBe(0);
      expect(fs.existsSync(path.join(env.mediaDir, 'products', '1'))).toBe(false);
    });

    it('retorna 404 quando não existe', async () => {
      const response = await request(app).delete('/v1/product/999').set(auth(token));
      expect(response.status).toBe(404);
    });
  });
});
