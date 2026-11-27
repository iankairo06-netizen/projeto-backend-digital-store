/**
 * Salva e remove as imagens dos produtos no disco.
 *
 * As imagens chegam na API em base64. Aqui nós:
 * 1. decodificamos o base64 para bytes;
 * 2. descobrimos o tipo REAL do arquivo pelos primeiros bytes ("magic numbers"),
 *    sem confiar só no campo `type` enviado pelo cliente;
 * 3. salvamos em public/media/products/<id do produto>/.
 */
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');
const AppError = require('./AppError');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB por imagem

// Assinaturas (primeiros bytes) de cada formato aceito.
const SIGNATURES = [
  { ext: 'png', mime: 'image/png', test: (b) => b.subarray(0, 4).toString('hex') === '89504e47' },
  { ext: 'jpg', mime: 'image/jpeg', test: (b) => b.subarray(0, 3).toString('hex') === 'ffd8ff' },
  { ext: 'gif', mime: 'image/gif', test: (b) => b.subarray(0, 4).toString('ascii') === 'GIF8' },
  {
    ext: 'webp',
    mime: 'image/webp',
    test: (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

/** Diz se o texto é uma URL (http/https) em vez de base64. */
function isUrl(content) {
  return /^https?:\/\//i.test(content);
}

/**
 * Converte o base64 (com ou sem o prefixo "data:image/png;base64,") em Buffer
 * e identifica o formato.
 * @returns {{ buffer: Buffer, ext: string }}
 */
function decodeImage(content) {
  const base64 = content.replace(/^data:[\w/+.-]+;base64,/, '').replace(/\s/g, '');

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw AppError.badRequest('Imagem inválida: o conteúdo deve estar em base64.');
  }

  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length === 0) {
    throw AppError.badRequest('Imagem inválida: conteúdo vazio.');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw AppError.badRequest('Imagem muito grande: o limite é de 5 MB por imagem.');
  }

  const signature = SIGNATURES.find((item) => item.test(buffer));
  if (!signature) {
    throw AppError.badRequest('Formato de imagem não suportado. Use PNG, JPG, GIF ou WEBP.');
  }

  return { buffer, ext: signature.ext };
}

/**
 * Salva a imagem e devolve o caminho RELATIVO que vai para o banco.
 * @param {number} productId
 * @param {string} content base64 da imagem
 * @returns {Promise<string>} ex.: "media/products/3/1732712345-a1b2c3d4.png"
 */
async function saveProductImage(productId, content) {
  const { buffer, ext } = decodeImage(content);
  const fileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const folder = path.join(env.mediaDir, 'products', String(productId));

  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, fileName), buffer);

  return `media/products/${productId}/${fileName}`;
}

/** Converte o caminho relativo salvo no banco no caminho absoluto no disco. */
function toAbsolutePath(relativePath) {
  // relativePath começa com "media/", e env.mediaDir já aponta para a pasta "media".
  return path.join(env.mediaDir, relativePath.replace(/^media\//, ''));
}

/**
 * Apaga arquivos de imagem. Só remove imagens enviadas pela API
 * (media/products/...); as imagens de exemplo dos seeders são preservadas.
 * Erros são ignorados: um arquivo que já não existe não deve quebrar a requisição.
 * @param {string[]} relativePaths
 */
async function deleteImages(relativePaths) {
  const removable = relativePaths.filter((item) => item.startsWith('media/products/'));
  await Promise.all(removable.map((item) => fs.rm(toAbsolutePath(item), { force: true })));
}

/** Remove a pasta inteira de imagens de um produto. */
async function deleteProductFolder(productId) {
  await fs.rm(path.join(env.mediaDir, 'products', String(productId)), { recursive: true, force: true });
}

/** Monta a URL pública da imagem (o que a API devolve no campo `content`). */
function toPublicUrl(relativePath) {
  return isUrl(relativePath) ? relativePath : `${env.appUrl}/${relativePath}`;
}

module.exports = {
  isUrl,
  decodeImage,
  saveProductImage,
  deleteImages,
  deleteProductFolder,
  toPublicUrl,
};
