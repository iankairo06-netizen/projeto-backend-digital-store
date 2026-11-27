/**
 * Erro "esperado" da aplicação, com o status HTTP que deve ser devolvido.
 *
 * Em vez de cada controller montar a resposta de erro, os services fazem
 * `throw new AppError(404, 'Produto não encontrado')` e o middleware
 * errorHandler transforma isso na resposta HTTP. Um único lugar trata erros.
 */
class AppError extends Error {
  /**
   * @param {number} status código HTTP (400, 401, 403, 404...)
   * @param {string} message mensagem para quem consome a API
   * @param {Array<{ field: string, message: string }>} [details] detalhes opcionais
   */
  constructor(status, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new AppError(400, message, details);
  }

  static unauthorized(message = 'Token de autenticação ausente ou inválido.') {
    return new AppError(401, message);
  }

  static forbidden(message = 'Você não tem permissão para executar esta ação.') {
    return new AppError(403, message);
  }

  static notFound(message = 'Recurso não encontrado.') {
    return new AppError(404, message);
  }
}

module.exports = AppError;
