const { app, request, resetDatabase, closeDatabase, createUserWithToken, auth } = require('./helpers');
const { User } = require('../src/models');

const validUser = {
  firstname: 'Ian',
  surname: 'Kairo',
  email: 'ian@mail.com',
  password: '123@123',
  confirmPassword: '123@123',
};

describe('Usuários', () => {
  beforeAll(resetDatabase);
  afterAll(closeDatabase);

  describe('POST /v1/user', () => {
    it('cadastra o usuário (201) sem devolver a senha', async () => {
      const response = await request(app).post('/v1/user').send(validUser);

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(Number),
        firstname: 'Ian',
        surname: 'Kairo',
        email: 'ian@mail.com',
      });
    });

    it('salva a senha como hash do bcrypt', async () => {
      const user = await User.scope('withPassword').findOne({ where: { email: 'ian@mail.com' } });
      expect(user.password).not.toBe('123@123');
      expect(user.password).toMatch(/^\$2[aby]\$/);
    });

    it('recusa e-mail repetido (400)', async () => {
      const response = await request(app).post('/v1/user').send(validUser);
      expect(response.status).toBe(400);
      expect(response.body.message).toMatch(/e-mail já está cadastrado/i);
    });

    it('recusa senhas diferentes (400)', async () => {
      const response = await request(app)
        .post('/v1/user')
        .send({ ...validUser, email: 'outro@mail.com', confirmPassword: 'diferente' });
      expect(response.status).toBe(400);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'confirmPassword' })]),
      );
    });

    it('recusa dados faltando (400)', async () => {
      const response = await request(app).post('/v1/user').send({ email: 'invalido' });
      expect(response.status).toBe(400);
      const fields = response.body.errors.map((error) => error.field);
      expect(fields).toEqual(expect.arrayContaining(['firstname', 'surname', 'email', 'password']));
    });
  });

  describe('GET /v1/user/:id', () => {
    it('retorna o usuário (200)', async () => {
      const { user } = await createUserWithToken({ firstname: 'Maria' });
      const response = await request(app).get(`/v1/user/${user.id}`);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ id: user.id, firstname: 'Maria', surname: 'User', email: user.email });
    });

    it('retorna 404 quando não existe', async () => {
      const response = await request(app).get('/v1/user/99999');
      expect(response.status).toBe(404);
    });

    it('retorna 400 para id inválido', async () => {
      const response = await request(app).get('/v1/user/abc');
      expect(response.status).toBe(400);
    });
  });

  describe('POST /v1/user/token', () => {
    it('gera o token com e-mail e senha corretos (200)', async () => {
      const response = await request(app)
        .post('/v1/user/token')
        .send({ email: 'ian@mail.com', password: '123@123' });
      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
    });

    it('recusa senha errada (400)', async () => {
      const response = await request(app)
        .post('/v1/user/token')
        .send({ email: 'ian@mail.com', password: 'errada' });
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /v1/user/:id', () => {
    it('exige token (401)', async () => {
      const { user } = await createUserWithToken();
      const response = await request(app).put(`/v1/user/${user.id}`).send({ firstname: 'Novo' });
      expect(response.status).toBe(401);
    });

    it('recusa token inválido (401)', async () => {
      const { user } = await createUserWithToken();
      const response = await request(app)
        .put(`/v1/user/${user.id}`)
        .set(auth('token-falso'))
        .send({ firstname: 'Novo' });
      expect(response.status).toBe(401);
    });

    it('não deixa alterar a conta de outra pessoa (403)', async () => {
      const { token } = await createUserWithToken();
      const { user: other } = await createUserWithToken();
      const response = await request(app)
        .put(`/v1/user/${other.id}`)
        .set(auth(token))
        .send({ firstname: 'Hacker' });
      expect(response.status).toBe(403);
    });

    it('atualiza o próprio usuário (204)', async () => {
      const { user, token } = await createUserWithToken();
      const response = await request(app)
        .put(`/v1/user/${user.id}`)
        .set(auth(token))
        .send({ firstname: 'Atualizado', surname: 'Sobrenome' });

      expect(response.status).toBe(204);
      expect(response.body).toEqual({});

      const updated = await request(app).get(`/v1/user/${user.id}`);
      expect(updated.body.firstname).toBe('Atualizado');
      expect(updated.body.surname).toBe('Sobrenome');
    });

    it('recusa corpo vazio (400)', async () => {
      const { user, token } = await createUserWithToken();
      const response = await request(app).put(`/v1/user/${user.id}`).set(auth(token)).send({});
      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /v1/user/:id', () => {
    it('exige token (401)', async () => {
      const { user } = await createUserWithToken();
      const response = await request(app).delete(`/v1/user/${user.id}`);
      expect(response.status).toBe(401);
    });

    it('exclui o próprio usuário (204)', async () => {
      const { user, token } = await createUserWithToken();
      const response = await request(app).delete(`/v1/user/${user.id}`).set(auth(token));
      expect(response.status).toBe(204);

      const after = await request(app).get(`/v1/user/${user.id}`);
      expect(after.status).toBe(404);
    });
  });
});
