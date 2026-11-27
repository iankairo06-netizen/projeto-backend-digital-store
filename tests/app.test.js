const { app, request, resetDatabase, closeDatabase } = require('./helpers');

describe('Aplicação', () => {
  beforeAll(resetDatabase);
  afterAll(closeDatabase);

  it('GET / responde com informações da API', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.body.name).toBe('Digital Store API');
  });

  it('serve a documentação OpenAPI em /docs.json', async () => {
    const response = await request(app).get('/docs.json');
    expect(response.status).toBe(200);
    expect(response.body.openapi).toMatch(/^3\./);
    expect(response.body.paths).toHaveProperty('/v1/product/search');
  });

  it('responde 404 para rotas inexistentes', async () => {
    const response = await request(app).get('/v1/nao-existe');
    expect(response.status).toBe(404);
    expect(response.body.message).toMatch(/Rota não encontrada/);
  });

  it('responde 400 para JSON mal formatado', async () => {
    const response = await request(app)
      .post('/v1/user')
      .set('Content-Type', 'application/json')
      .send('{ "firstname": ');
    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/JSON inválido/);
  });
});
