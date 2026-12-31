import { Router } from 'express';
import { obterFilme, pesquisarFilmes } from '../services/tmdb.js';
import {
  validarId,
  validarOrdem,
  validarOrdenacao,
  validarPagina,
  validarQuery,
} from '../utils/validacao.js';

export const routerFilmes = Router();

function criarErroValidacao(mensagem) {
  const erro = new Error(mensagem);
  erro.status = 400;
  erro.codigo = 'VALIDACAO';
  return erro;
}

function ordenarResultados(resultados, campo, ordem) {
  const fator = ordem === 'asc' ? 1 : -1;

  return [...resultados].sort((filmeA, filmeB) => {
    const valorA = filmeA[campo];
    const valorB = filmeB[campo];
    const comparacao = typeof valorA === 'string'
      ? valorA.localeCompare(valorB ?? '', 'pt-PT')
      : Number(valorA ?? 0) - Number(valorB ?? 0);

    return comparacao * fator;
  });
}

routerFilmes.get('/pesquisa', async (req, res, next) => {
  const { query } = req.query;
  const pagina = req.query.page ?? '1';
  const ordenacao = req.query.sort ?? 'popularidade';
  const ordem = req.query.order ?? 'desc';

  if (!validarQuery(query)) {
    return next(criarErroValidacao('A pesquisa é obrigatória e deve ter até 100 caracteres.'));
  }
  if (!validarPagina(pagina)) {
    return next(criarErroValidacao('A página deve ser um inteiro positivo.'));
  }
  if (!validarOrdenacao(ordenacao)) {
    return next(criarErroValidacao('O critério de ordenação não é válido.'));
  }
  if (!validarOrdem(ordem)) {
    return next(criarErroValidacao('A ordem deve ser asc ou desc.'));
  }

  try {
    const resultado = await pesquisarFilmes(query.trim(), Number(pagina));
    resultado.resultados = ordenarResultados(resultado.resultados, ordenacao, ordem);
    res.json(resultado);
  } catch (erro) {
    next(erro);
  }
});

routerFilmes.get('/:id', async (req, res, next) => {
  const { id } = req.params;

  if (!validarId(id)) {
    return next(criarErroValidacao('O identificador do filme deve ser um inteiro positivo.'));
  }

  try {
    const filme = await obterFilme(Number(id));
    res.json(filme);
  } catch (erro) {
    next(erro);
  }
});