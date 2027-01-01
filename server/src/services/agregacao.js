import { pesquisarFilmes } from './tmdb.js';

const RESULTADOS_POR_PAGINA = 20;

export async function pesquisarFilmesAgregados(query, limite) {
  try {
    const primeiraPagina = await pesquisarFilmes(query, 1);
    const totalPaginas = primeiraPagina.totalPaginas ?? 0;
    const paginasNecessarias = Math.min(
      Math.ceil(limite / RESULTADOS_POR_PAGINA),
      totalPaginas,
    );
    const paginasAdicionais = Array.from(
      { length: Math.max(0, paginasNecessarias - 1) },
      (_, indice) => pesquisarFilmes(query, indice + 2),
    );
    const resultadosAdicionais = await Promise.all(paginasAdicionais);
    const todosResultados = [primeiraPagina, ...resultadosAdicionais]
      .flatMap((pagina) => pagina.resultados);
    const idsVistos = new Set();
    const resultadosUnicos = todosResultados.filter((filme) => {
      if (idsVistos.has(filme.id)) return false;

      idsVistos.add(filme.id);
      return true;
    });

    return {
      resultados: resultadosUnicos.slice(0, limite),
      totalResultados: primeiraPagina.totalResultados,
      totalPaginas,
      limite,
    };
  } catch (erro) {
    if (erro.status === 404) {
      return {
        resultados: [],
        totalResultados: 0,
        totalPaginas: 0,
        limite,
      };
    }

    throw erro;
  }
}