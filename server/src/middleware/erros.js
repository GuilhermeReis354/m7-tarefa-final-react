export function middlewareErros(erro, req, res, next) {
  let status = erro.status || 500;
  let codigo = erro.codigo;
  let mensagem;

  if (codigo === 'VALIDACAO') {
    status = 400;
    mensagem = erro.message;
  } else if (codigo === 'ROTA_NAO_ENCONTRADA') {
    status = 404;
    mensagem = 'A rota solicitada não existe.';
  } else if (codigo === 'TIMEOUT') {
    status = 504;
    mensagem = 'A API demorou demasiado a responder.';
  } else if (status === 401) {
    status = 500;
    codigo = 'CONFIGURACAO_API';
    mensagem = 'Erro de configuração do servidor.';
  } else if (status === 429) {
    codigo = 'LIMITE_PEDIDOS';
    mensagem = 'Demasiados pedidos. Tenta novamente dentro de instantes.';
  } else if (status === 404 && codigo === 'TMDB_ERRO') {
    codigo = 'FILME_NAO_ENCONTRADO';
    mensagem = 'Não encontrámos nenhum filme com este identificador.';
  } else if (codigo === 'TMDB_ERRO' || codigo === 'ERRO_EXTERNO') {
    status = 502;
    codigo = 'ERRO_EXTERNO';
    mensagem = 'Não foi possível comunicar com a API externa.';
  } else {
    status = status >= 500 ? 500 : status;
    codigo = status >= 500 ? 'ERRO_INTERNO' : codigo || 'ERRO_PEDIDO';
    mensagem = status >= 500
      ? 'Ocorreu um erro interno no servidor.'
      : 'Não foi possível processar o pedido.';
  }

  res.status(status).json({
    erro: { codigo, mensagem },
  });
}