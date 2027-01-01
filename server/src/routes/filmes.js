import { Router } from 'express';
import { pesquisarFilmesAgregados } from '../services/agregacao.js';
import { obterFilme } from '../services/tmdb.js';
import {
  validarId,
  validarLimite,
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

  return resultados
    .map((filme, indice) => ({ filme, indice }))
    .sort((entradaA, entradaB) => {
      const valorA = entradaA.filme[campo];
      const valorB = entradaB.filme[campo];
      const nuloA = valorA === null || valorA === undefined;
      const nuloB = valorB === null || valorB === undefined;

      if (nuloA || nuloB) {
        if (nuloA && nuloB) return entradaA.indice - entradaB.indice;
        return nuloA ? 1 : -1;
      }

      const comparacao = typeof valorA === 'string'
        ? valorA.localeCompare(valorB, 'pt-PT')
        : Number(valorA) - Number(valorB);

      return comparacao === 0
        ? entradaA.indice - entradaB.indice
        : comparacao * fator;
    })
    .map(({ filme }) => filme);
}

routerFilmes.get('/pesquisa', async (req, res, next) => {
  const { query } = req.query;
  const pagina = req.query.page ?? '1';
  const ordenacao = req.query.sort ?? 'popularidade';
  const ordem = req.query.order ?? 'desc';
  const limite = req.query.limite ?? '40';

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
  if (!validarLimite(limite)) {
    return next(criarErroValidacao('O limite deve ser um inteiro entre 20 e 100.'));
  }

  try {
    const resultado = await pesquisarFilmesAgregados(query.trim(), Number(limite));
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