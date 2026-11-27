/**
 * Teste "de fumaça": com a API rodando (npm run dev) e o banco com os seeders,
 * chama os principais endpoints de ponta a ponta e confere os status HTTP.
 *
 * Uso: node scripts/smoke-test.js [url]   (padrão: http://localhost:3000)
 */
const BASE_URL = (process.argv[2] || process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

let failures = 0;

async function call(method, path, { body, token } = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

function check(description, condition, extra = '') {
  console.log(`${condition ? '✔' : '✘'} ${description}${extra ? ` ${extra}` : ''}`);
  if (!condition) failures += 1;
}

async function main() {
  console.log(`Testando ${BASE_URL}\n`);

  // Documentação
  const docs = await fetch(`${BASE_URL}/docs/`);
  const docsHtml = await docs.text();
  check('abre a documentação Swagger em /docs', docs.status === 200 && docsHtml.includes('swagger-ui'));

  // Seeds
  const categories = await call('GET', '/v1/category/search?limit=-1');
  check('lista as categorias dos seeders', categories.status === 200 && categories.body.total >= 7);

  const products = await call('GET', '/v1/product/search?category_ids=6&fields=name,price,images');
  check('busca produtos por categoria', products.status === 200 && products.body.data.length >= 1);

  const seedImage = products.body.data[0]?.images?.[0]?.content;
  const image = seedImage ? await fetch(seedImage) : null;
  check('serve as imagens dos seeders', image?.status === 200, seedImage);

  // Login
  const login = await call('POST', '/v1/user/token', {
    body: { email: 'admin@digitalstore.com', password: '123@123' },
  });
  check('gera token com o usuário dos seeders', login.status === 200 && Boolean(login.body.token));
  const { token } = login.body;

  const noToken = await call('POST', '/v1/category', { body: { name: 'Sem token' } });
  check('bloqueia POST sem token (401)', noToken.status === 401);

  // CRUD de categoria
  const category = await call('POST', '/v1/category', { token, body: { name: 'Smoke Test', use_in_menu: true } });
  check('cria categoria (201)', category.status === 201, `id=${category.body?.id}`);

  // CRUD de produto
  const product = await call('POST', '/v1/product', {
    token,
    body: {
      enabled: true,
      name: 'Produto Smoke Test',
      price: 100,
      price_with_discount: 80,
      category_ids: [category.body.id],
      images: [{ type: 'image/png', content: PNG_BASE64 }],
      options: [{ title: 'Tamanho', shape: 'square', radius: '4px', type: 'text', values: ['P', 'M'] }],
    },
  });
  check('cria produto com imagem e opção (201)', product.status === 201, `id=${product.body?.id}`);

  const uploaded = await fetch(product.body.images[0].content);
  check('imagem enviada fica acessível', uploaded.status === 200);

  const update = await call('PUT', `/v1/product/${product.body.id}`, {
    token,
    body: { price: 90, options: [{ id: product.body.options[0].id, values: ['G'] }] },
  });
  check('atualiza produto (204)', update.status === 204);

  const updated = await call('GET', `/v1/product/${product.body.id}`);
  check('atualização foi salva', updated.body.price === 90 && updated.body.options[0].values[0] === 'G');

  const removeProduct = await call('DELETE', `/v1/product/${product.body.id}`, { token });
  check('exclui produto (204)', removeProduct.status === 204);

  const removeCategory = await call('DELETE', `/v1/category/${category.body.id}`, { token });
  check('exclui categoria (204)', removeCategory.status === 204);

  const missing = await call('GET', `/v1/product/${product.body.id}`);
  check('produto excluído retorna 404', missing.status === 404);

  console.log(failures ? `\n${failures} verificação(ões) falharam.` : '\nTudo certo!');
  process.exit(failures ? 1 : 0);
}

main().catch((error) => {
  console.error('Erro ao executar o smoke test:', error.message);
  process.exit(1);
});
