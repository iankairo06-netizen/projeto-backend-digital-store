/**
 * Gera um slug amigável para URL.
 * @example slugify('Tênis Nike Air - Masculino') // "tenis-nike-air-masculino"
 * @param {string} text
 */
function slugify(text = '') {
  return text
    .normalize('NFD') // separa letras dos acentos
    .replace(/[̀-ͯ]/g, '') // remove os acentos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-') // tudo que não é letra/número vira "-"
    .replace(/^-+|-+$/g, ''); // tira "-" do começo e do fim
}

module.exports = slugify;
