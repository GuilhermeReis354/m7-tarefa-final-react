const TMDB_BASE_URL = 'https://api.themoviedb.org/3/';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w342';
const TEMPO_LIMITE_MS = 8000;

// Centraliza os pedidos e erros da TMDB.
async function fetchTmdb(caminho, parametros = {}) {
  const url = new URL(caminho.replace(/^\/+/, ''), TMDB_BASE_URL);
  const parametrosUrl = new URLSearchParams(parametros);
  parametrosUrl.set('api_key', process.env.TMDB_API_KEY ?? '');
  parametrosUrl.set('language', 'pt-PT');
  url.search = parametrosUrl.toString();

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TEMPO_LIMITE_MS);

  try {
    const resposta = await fetch(url, { signal: controlador.signal });

    if (!resposta.ok) {
      const erro = new Error(`Erro da TMDB: ${resposta.status}`);
      erro.status = resposta.status;
      erro.codigo = 'TMDB_ERRO';
      throw erro;
    }

    return await resposta.json();
  } catch (erro) {
    if (controlador.signal.aborted || erro.name === 'AbortError') {
      const erroTimeout = new Error('Tempo limite excedido ao contactar a TMDB.');
      erroTimeout.status = 504;
      erroTimeout.codigo = 'TIMEOUT';
      throw erroTimeout;
    }

    if (erro.codigo) throw erro;

    const erroExterno = new Error('Não foi possível comunicar com a API externa.');
    erroExterno.status = 502;
    erroExterno.codigo = 'ERRO_EXTERNO';
    throw erroExterno;
  } finally {
    clearTimeout(temporizador);
  }
}

// Converte os campos da TMDB para o formato da aplicação.
export function normalizarFilme(bruto) {
  return {
    id: bruto.id,
    titulo: bruto.title,
    sinopse: bruto.overview,
    dataLancamento: bruto.release_date,
    nota: bruto.vote_average,
    popularidade: bruto.popularity,
    adulto: bruto.adult,
    posterUrl: bruto.poster_path
      ? `${TMDB_IMAGE_BASE_URL}${bruto.poster_path}`
      : null,
  };
}

export async function pesquisarFilmes(query, pagina = 1) {
  const resposta = await fetchTmdb('search/movie', {
    query,
    page: pagina,
    include_adult: false,
  });

  return {
    resultados: resposta.results.map(normalizarFilme),
    pagina: resposta.page,
    totalPaginas: resposta.total_pages,
    totalResultados: resposta.total_results,
  };
}

export async function obterFilme(id) {
  const filme = await fetchTmdb(`movie/${encodeURIComponent(id)}`);
  return normalizarFilme(filme);
}