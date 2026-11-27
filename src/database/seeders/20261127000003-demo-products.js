'use strict';

/**
 * Produtos de exemplo (os mesmos tênis do front-end da Digital Store),
 * com imagens, opções (tamanho e cor) e categorias.
 * As imagens ficam em public/media/seed e são servidas em /media/seed/...
 *
 * @type {import('sequelize-cli').Migration}
 */
const PRODUCTS = [
  {
    id: 1,
    name: 'Tênis Air Jordan 1 Mid SE - Masculino',
    slug: 'tenis-air-jordan-1-mid-se-masculino',
    price: 999.9,
    price_with_discount: 799.9,
    stock: 10,
    description: 'Couro premium, amortecimento Air no calcanhar e o visual clássico em preto, branco e vermelho.',
    images: ['product-thumb-1.jpeg', 'product-image-1.jpeg', 'product-image-3.jpeg'],
    categories: [1, 6],
  },
  {
    id: 2,
    name: 'Tênis Air Jordan 1 Retro High OG - Unissex',
    slug: 'tenis-air-jordan-1-retro-high-og-unissex',
    price: 1299.9,
    price_with_discount: 0, // 0 = sem desconto
    stock: 4,
    description: 'Cano alto, cabedal em couro e solado de borracha com tração em espinha de peixe.',
    images: ['product-thumb-2.jpeg', 'product-image-2.jpeg'],
    categories: [1],
  },
  {
    id: 3,
    name: 'K-Swiss V8 - Masculino',
    slug: 'k-swiss-v8-masculino',
    price: 200,
    price_with_discount: 100,
    stock: 25,
    description: 'Tênis casual em lona encerada marrom, palmilha macia e solado vulcanizado.',
    images: ['product-thumb-3.jpeg', 'product-image-4.jpeg'],
    categories: [1, 6, 7],
  },
  {
    id: 4,
    name: 'Tênis Puma RS-X Retro - Unissex',
    slug: 'tenis-puma-rs-x-retro-unissex',
    price: 549.9,
    price_with_discount: 439.9,
    stock: 8,
    description: 'Design retrô dos anos 80 com amortecimento moderno e cabedal em mesh e camurça.',
    images: ['product-thumb-4.jpeg'],
    categories: [1, 6],
  },
  {
    id: 5,
    name: 'Tênis Nike SuperRep Go 3 - Masculino',
    slug: 'tenis-nike-superrep-go-3-masculino',
    price: 499.9,
    price_with_discount: 0,
    stock: 0,
    description: 'Feito para treinos funcionais: espuma macia, base larga e cabedal respirável.',
    images: ['product-thumb-5.jpeg', 'product-image-5.jpeg'],
    categories: [1],
  },
];

const SIZE_VALUES = '39,40,41,42,43';
const COLOR_VALUES = '#6FEEFF,#FF6969,#5E5E5E,#6D70B7';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      'products',
      PRODUCTS.map(({ images, categories, ...product }) => ({
        ...product,
        enabled: true,
        use_in_menu: false,
        created_at: now,
        updated_at: now,
      })),
    );

    await queryInterface.bulkInsert(
      'product_images',
      PRODUCTS.flatMap((product) =>
        product.images.map((file) => ({
          product_id: product.id,
          enabled: true,
          path: `media/seed/${file}`,
        })),
      ),
    );

    await queryInterface.bulkInsert(
      'product_options',
      PRODUCTS.flatMap((product) => [
        { product_id: product.id, title: 'Tamanho', shape: 'square', radius: 4, type: 'text', values: SIZE_VALUES },
        { product_id: product.id, title: 'Cor', shape: 'circle', radius: 0, type: 'color', values: COLOR_VALUES },
      ]),
    );

    await queryInterface.bulkInsert(
      'product_categories',
      PRODUCTS.flatMap((product) =>
        product.categories.map((categoryId) => ({ product_id: product.id, category_id: categoryId })),
      ),
    );
  },

  async down(queryInterface) {
    const ids = PRODUCTS.map((product) => product.id);
    // A ordem importa: primeiro as tabelas que dependem de products.
    await queryInterface.bulkDelete('product_categories', { product_id: ids });
    await queryInterface.bulkDelete('product_options', { product_id: ids });
    await queryInterface.bulkDelete('product_images', { product_id: ids });
    await queryInterface.bulkDelete('products', { id: ids });
  },
};
