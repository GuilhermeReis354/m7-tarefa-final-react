export function middlewareErros(erro, req, res, next) {
  const status = erro.status || 500;
  const codigo = erro.codigo || (status >= 500 ? 'ERRO_INTERNO' : 'ERRO_PEDIDO');
  const mensagens = {
    TIMEOUT: 'A TMDB demorou demasiado a responder.',
    TMDB_ERRO: 'Não foi possível obter os dados dos filmes.',
    ROTA_NAO_ENCONTRADA: 'A rota solicitada não existe.',
  };
  const mensagem = codigo === 'VALIDACAO'
    ? erro.message
    : mensagens[codigo] || (status >= 500
      ? 'Ocorreu um erro interno no servidor.'
      : 'Não foi possível processar o pedido.');

  res.status(status).json({
    erro: { codigo, mensagem },
  });
}