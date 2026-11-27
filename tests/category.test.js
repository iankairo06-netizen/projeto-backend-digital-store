const { app, request, resetDatabase, closeDatabase, createUserWithToken, auth } = require('./helpers');
const { Category } = require('../src/models');

describe('Categorias', () => {
  let token;

  beforeAll(async () => {
    await resetDatabase();
    ({ token } = await createUserWithToken());

    // 15 categorias: as 5 primeiras aparecem no menu
    await Category.bulkCreate(
      Array.from({ length: 15 }, (_, index) => ({
        name: `Categoria ${index + 1}`,
        slug: `categoria-${index + 1}`,
        use_in_menu: index < 5,
      })),
    );
  });

  afterAll(closeDatabase);

  describe('GET /v1/category/search', () => {
    it('usa limit=12 e page=1 por padrão', async () => {
      const response = await request(app).get('/v1/category/search');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ total: 15, limit: 12, page: 1 });
      expect(response.body.data).toHaveLength(12);
      expect(response.body.data[0]).toEqual({
        id: 1,
        name: 'Categoria 1',
        slug: 'categoria-1',
        use_in_menu: true,
      });
    });

    it('pagina os resultados', async () => {
      const response = await request(app).get('/v1/category/search?limit=5&page=2');
      expect(response.body.data.map((category) => category.id)).toEqual([6, 7, 8, 9, 10]);
      expect(response.body).toMatchObject({ total: 15, limit: 5, page: 2 });
    });

    it('limit=-1 traz todos', async () => {
      const response = await request(app).get('/v1/category/search?limit=-1');
      expect(response.body.data).toHaveLength(15);
      expect(response.body.limit).toBe(-1);
    });

    it('fields limita os campos retornados', async () => {
      const response = await request(app).get('/v1/category/search?fields=name,slug&limit=1');
      expect(response.body.data[0]).toEqual({ id: 1, name: 'Categoria 1', slug: 'categoria-1' });
    });

    it('use_in_menu=true filtra as categorias do menu', async () => {
      const response = await request(app).get('/v1/category/search?use_in_menu=true&limit=-1');
      expect(response.body.total).toBe(5);
      expect(response.body.data.every((category) => category.use_in_menu === true)).toBe(true);
    });

    it('recusa parâmetros inválidos (400)', async () => {
      const invalidLimit = await request(app).get('/v1/category/search?limit=0');
      const invalidField = await request(app).get('/v1/category/search?fields=senha');
      expect(invalidLimit.status).toBe(400);
      expect(invalidField.status).toBe(400);
    });
  });

  describe('GET /v1/category/:id', () => {
    it('retorna a categoria (200)', async () => {
      const response = await request(app).get('/v1/category/2');
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ id: 2, name: 'Categoria 2', slug: 'categoria-2', use_in_menu: true });
    });

    it('retorna 404 quando não existe', async () => {
      const response = await request(app).get('/v1/category/999');
      expect(response.status).toBe(404);
    });
  });

  describe('POST /v1/category', () => {
    it('exige token (401)', async () => {
      const response = await request(app).post('/v1/category').send({ name: 'Shoes' });
      expect(response.status).toBe(401);
    });

    it('cria a categoria e gera o slug a partir do nome (201)', async () => {
      const response = await request(app)
        .post('/v1/category')
        .set(auth(token))
        .send({ name: 'Tênis de Corrida', use_in_menu: true });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(Number),
        name: 'Tênis de Corrida',
        slug: 'tenis-de-corrida',
        use_in_menu: true,
      });
    });

    it('recusa slug repetido (400)', async () => {
      const response = await request(app)
        .post('/v1/category')
        .set(auth(token))
        .send({ name: 'Outra', slug: 'categoria-1' });
      expect(response.status).toBe(400);
    });

    it('recusa dados inválidos (400)', async () => {
      const response = await request(app)
        .post('/v1/category')
        .set(auth(token))
        .send({ name: '', use_in_menu: 'sim' });
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /v1/category/:id', () => {
    it('atualiza a categoria (204)', async () => {
      const response = await request(app)
        .put('/v1/category/3')
        .set(auth(token))
        .send({ name: 'Shoes', slug: 'shoes', use_in_menu: true });
      expect(response.status).toBe(204);

      const updated = await request(app).get('/v1/category/3');
      expect(updated.body).toEqual({ id: 3, name: 'Shoes', slug: 'shoes', use_in_menu: true });
    });

    it('retorna 404 quando não existe', async () => {
      const response = await request(app).put('/v1/category/999').set(auth(token)).send({ name: 'X' });
      expect(response.status).toBe(404);
    });

    it('exige token (401)', async () => {
      const response = await request(app).put('/v1/category/3').send({ name: 'X' });
      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /v1/category/:id', () => {
    it('exclui a categoria (204)', async () => {
      const response = await request(app).delete('/v1/category/4').set(auth(token));
      expect(response.status).toBe(204);

      const after = await request(app).get('/v1/category/4');
      expect(after.status).toBe(404);
    });

    it('retorna 404 quando não existe', async () => {
      const response = await request(app).delete('/v1/category/999').set(auth(token));
      expect(response.status).toBe(404);
    });
  });
});
