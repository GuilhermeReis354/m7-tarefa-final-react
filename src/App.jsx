import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';

const POSTER_FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450">
      <rect width="100%" height="100%" fill="#1e293b"/>
      <text x="50%" y="50%" fill="#94a3b8" font-family="sans-serif"
            font-size="16" text-anchor="middle" dominant-baseline="middle">
        Sem cartaz
      </text>
    </svg>`
  );

function formatarTexto(valor, fallback = '—') {
  if (typeof valor !== 'string') return fallback;
  const t = valor.trim();
  return t.length ? t : fallback;
}

function formatarNumero(valor, opcoes = {}) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('pt-PT', { maximumFractionDigits: 1, ...opcoes });
}

function formatarData(dataStr, fallback = '—') {
  if (!dataStr) return fallback;
  const d = new Date(dataStr);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function formatarBooleano(valor) {
  if (typeof valor !== 'boolean') return '—';
  return valor ? '✔ Sim' : '✖ Não';
}

function obterUrlPoster(posterUrl) {
  if (!posterUrl || typeof posterUrl !== 'string') return POSTER_FALLBACK;
  if (posterUrl.startsWith('http')) return posterUrl;
  return `https://image.tmdb.org/t/p/w500${posterUrl}`;
}

function useDebounce(valor, delay = 400) {
  const [debounced, setDebounced] = useState(valor);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(valor), delay);
    return () => clearTimeout(timer);
  }, [valor, delay]);

  return debounced;
}

const TIMEOUT_MS = 8000;

class ErroApi extends Error {
  constructor(message, { status = 0, tipo = 'ERRO' } = {}) {
    super(message);
    this.name = 'ErroApi';
    this.status = status;
    this.tipo = tipo;
  }
}

async function fetchComTimeout(
  url,
  { signalExterno, timeout = TIMEOUT_MS, headers = {} } = {}
) {
  const controller = new AbortController();
  let timeoutAtingido = false;

  const timer = setTimeout(() => {
    timeoutAtingido = true;
    controller.abort();
  }, timeout);

  const aoAbortarExterno = () => controller.abort();
  if (signalExterno) {
    if (signalExterno.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      signalExterno.addEventListener('abort', aoAbortarExterno, { once: true });
    }
  }

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', ...headers },
    });

    if (!response.ok) {
      let erroPayload = null;
      try {
        erroPayload = await response.json();
      } catch {
        erroPayload = null;
      }

      const codigo = erroPayload?.erro?.codigo || '';
      const mensagemServidor = erroPayload?.erro?.mensagem || '';

      if (response.status === 404 && codigo === 'FILME_NAO_ENCONTRADO') {
        throw new ErroApi(mensagemServidor || 'Filme não encontrado.', {
          status: 404,
          tipo: 'NOT_FOUND',
        });
      }

      if (response.status === 400) {
        throw new ErroApi(mensagemServidor || 'Parâmetros inválidos.', {
          status: 400,
          tipo: 'VALIDACAO',
        });
      }

      if (response.status === 429) {
        throw new ErroApi(
          mensagemServidor || 'Demasiados pedidos à API (429). Aguarda e tenta novamente.',
          { status: 429, tipo: 'RATE_LIMIT' }
        );
      }

      if (response.status === 504) {
        throw new ErroApi(
          mensagemServidor || 'A API demorou demasiado a responder (timeout).',
          { status: 504, tipo: 'TIMEOUT' }
        );
      }

      throw new ErroApi(
        mensagemServidor || `O servidor respondeu com erro (${response.status}).`,
        { status: response.status, tipo: 'HTTP' }
      );
    }

    return await response.json();
  } catch (err) {
    if (err instanceof ErroApi) throw err;

    if (err.name === 'AbortError') {
      if (timeoutAtingido) {
        throw new ErroApi('O pedido demorou demasiado tempo (timeout). Tenta novamente.', {
          status: 408,
          tipo: 'TIMEOUT',
        });
      }
      throw err;
    }

    throw new ErroApi('Falha de ligação à rede ou servidor indisponível.', {
      status: 0,
      tipo: 'NETWORK',
    });
  } finally {
    clearTimeout(timer);
    if (signalExterno) {
      signalExterno.removeEventListener('abort', aoAbortarExterno);
    }
  }
}

async function pesquisarFilmes({
  query = '',
  sort = 'popularidade',
  order = 'desc',
  signal,
} = {}) {
  const params = new URLSearchParams();
  params.set('query', query.trim());
  params.set('limite', '40');
  params.set('sort', sort);
  params.set('order', order);

  const url = `/api/filmes/pesquisa?${params.toString()}`;
  const payload = await fetchComTimeout(url, { signal });

  if (Array.isArray(payload?.resultados)) return payload.resultados;
  if (Array.isArray(payload)) return payload;
  return [];
}

const CHAVE_FAVORITOS = 'm7_filmes_favoritos_v1';
const CHAVE_FILTROS = 'm7_filmes_filtros_v1';

function lerStorage(chave, fallback) {
  try {
    const raw = localStorage.getItem(chave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function gravarStorage(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
  }
}

function usePesquisaFilmes({ query, sort, order }) {
  const [estado, setEstado] = useState('empty');
  const [filmes, setFilmes] = useState([]);
  const [erroMensagem, setErroMensagem] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const tentarDeNovo = useCallback(() => setTentativa((n) => n + 1), []);

  useEffect(() => {
    const termo = (query || '').trim();

    if (termo.length < 2) {
      setFilmes([]);
      setErroMensagem('');
      setEstado('empty');
      return undefined;
    }

    const controller = new AbortController();

    async function carregar() {
      setEstado('loading');
      setErroMensagem('');

      try {
        const lista = await pesquisarFilmes({
          query: termo,
          sort,
          order,
          signal: controller.signal,
        });

        if (!lista.length) {
          setFilmes([]);
          setEstado('empty');
        } else {
          setFilmes(lista);
          setEstado('success');
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (err.tipo === 'NOT_FOUND') {
          setFilmes([]);
          setEstado('empty');
          return;
        }
        if (err.tipo === 'VALIDACAO') {
          setFilmes([]);
          setErroMensagem(err.message || 'Parâmetros inválidos.');
          setEstado('error');
          return;
        }
        setErroMensagem(err.message || 'Ocorreu um erro inesperado.');
        setEstado('error');
      }
    }

    carregar();
    return () => controller.abort();
  }, [query, sort, order, tentativa]);

  return { estado, filmes, erroMensagem, tentarDeNovo };
}

function BarraPesquisa({ valor, onChange, onPesquisaImediata }) {
  const inputRef = useRef(null);
  const [erroValidacao, setErroValidacao] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const input = inputRef.current;
    const termo = valor.trim();

    if (termo.length < 2) {
      input.setCustomValidity('Introduz pelo menos 2 caracteres para pesquisar.');
      input.reportValidity();
      setErroValidacao('Introduz pelo menos 2 caracteres.');
      return;
    }

    input.setCustomValidity('');
    setErroValidacao('');
    onPesquisaImediata(termo);
  }

  function handleChange(e) {
    if (inputRef.current) inputRef.current.setCustomValidity('');
    setErroValidacao('');
    onChange(e.target.value);
  }

  return (
    <form className="barra-pesquisa" onSubmit={handleSubmit} noValidate>
      <label htmlFor="pesquisa-input">Pesquisar filmes</label>
      <div className="barra-pesquisa-linha">
        <input
          ref={inputRef}
          id="pesquisa-input"
          name="query"
          type="search"
          placeholder="Ex.: Matrix, Inception, Dune…"
          value={valor}
          onChange={handleChange}
          minLength={2}
          maxLength={100}
          aria-describedby={erroValidacao ? 'pesquisa-erro' : undefined}
        />
        <button type="submit">Pesquisar</button>
      </div>
      {erroValidacao && (
        <span id="pesquisa-erro" className="erro-validacao" role="alert">
          {erroValidacao}
        </span>
      )}
    </form>
  );
}

function FiltrosOrdenacao({
  ordenarPor,
  onOrdenarPorChange,
  ordem,
  onOrdemChange,
  filtroAdulto,
  onFiltroAdultoChange,
  notaMinima,
  onNotaMinimaChange,
}) {
  return (
    <section className="filtros-ordenacao" aria-label="Filtros e ordenação">
      <div className="campo">
        <label htmlFor="ordenar-por">Ordenar por</label>
        <select
          id="ordenar-por"
          value={ordenarPor}
          onChange={(e) => onOrdenarPorChange(e.target.value)}
        >
          <option value="popularidade">Popularidade</option>
          <option value="titulo">Título</option>
          <option value="dataLancamento">Data de lançamento</option>
          <option value="nota">Avaliação</option>
        </select>
      </div>

      <div className="campo">
        <label htmlFor="ordem">Direção</label>
        <select id="ordem" value={ordem} onChange={(e) => onOrdemChange(e.target.value)}>
          <option value="asc">Ascendente</option>
          <option value="desc">Descendente</option>
        </select>
      </div>

      <div className="campo">
        <label htmlFor="filtro-adulto">Conteúdo adulto</label>
        <select
          id="filtro-adulto"
          value={filtroAdulto}
          onChange={(e) => onFiltroAdultoChange(e.target.value)}
        >
          <option value="todos">Todos</option>
          <option value="naoAdulto">Apenas não adultos</option>
          <option value="apenasAdulto">Apenas adultos</option>
        </select>
      </div>

      <div className="campo">
        <label htmlFor="filtro-nota">Nota mínima</label>
        <select
          id="filtro-nota"
          value={notaMinima}
          onChange={(e) => onNotaMinimaChange(Number(e.target.value))}
        >
          <option value={0}>Todas</option>
          <option value={5}>5 ou mais</option>
          <option value={7}>7 ou mais</option>
          <option value={8}>8 ou mais</option>
        </select>
      </div>
    </section>
  );
}

function EstadoMensagem({ estado, mensagemErro, onRetry, temQuery }) {
  if (estado === 'success') return null;

  if (estado === 'loading') {
    return (
      <div className="estado estado-loading" role="status" aria-live="polite">
        <p>A carregar filmes…</p>
      </div>
    );
  }

  if (estado === 'empty') {
    return (
      <div className="estado estado-empty" role="status" aria-live="polite">
        <p>
          {temQuery
            ? 'Nenhum filme encontrado. Experimenta outro termo ou filtro.'
            : 'Escreve pelo menos 2 caracteres para pesquisar filmes.'}
        </p>
      </div>
    );
  }

  if (estado === 'error') {
    return (
      <div className="estado estado-error" role="alert" aria-live="assertive">
        <p>{mensagemErro || 'Não foi possível obter os filmes.'}</p>
        <button type="button" onClick={onRetry}>
          Tentar de novo
        </button>
      </div>
    );
  }

  return null;
}

function CartaoFilme({ filme, favorito, onToggleFavorito }) {
  const [imgErro, setImgErro] = useState(false);

  const titulo = formatarTexto(filme.titulo);
  const sinopse = formatarTexto(filme.sinopse, 'Sem sinopse disponível.');
  const data = formatarData(filme.dataLancamento);
  const nota = formatarNumero(filme.nota);
  const popularidade = formatarNumero(filme.popularidade);
  const adulto = formatarBooleano(Boolean(filme.adulto));
  const poster = imgErro ? POSTER_FALLBACK : obterUrlPoster(filme.posterUrl);

  return (
    <article className="cartao-filme">
      <img
        src={poster}
        alt={`Cartaz do filme ${titulo}`}
        onError={() => setImgErro(true)}
        loading="lazy"
      />
      <div className="cartao-conteudo">
        <h3>{titulo}</h3>
        <p className="sinopse">{sinopse}</p>
        <dl className="meta">
          <div>
            <dt>Lançamento:</dt>
            <dd>{data}</dd>
          </div>
          <div>
            <dt>Nota:</dt>
            <dd>{nota} / 10</dd>
          </div>
          <div>
            <dt>Popularidade:</dt>
            <dd>{popularidade}</dd>
          </div>
          <div>
            <dt>Adulto:</dt>
            <dd>
              <span className={`badge ${filme.adulto ? 'badge-sim' : 'badge-nao'}`}>
                {adulto}
              </span>
            </dd>
          </div>
        </dl>
        <button
          type="button"
          className={`btn-favorito ${favorito ? 'ativo' : ''}`}
          aria-pressed={favorito}
          onClick={() => onToggleFavorito(filme)}
        >
          {favorito ? '★ Remover favorito' : '☆ Adicionar aos favoritos'}
        </button>
      </div>
    </article>
  );
}

function ListaFilmes({ filmes, ehFavorito, onToggleFavorito }) {
  if (!filmes.length) return null;
  return (
    <section className="grelha-filmes" aria-label="Lista de filmes">
      {filmes.map((filme) => (
        <CartaoFilme
          key={filme.id ?? `${filme.titulo}-${filme.dataLancamento}`}
          filme={filme}
          favorito={ehFavorito(filme)}
          onToggleFavorito={onToggleFavorito}
        />
      ))}
    </section>
  );
}

function Paginacao({
  paginaAtual,
  totalPaginas,
  totalItens,
  itensPorPagina,
  onPaginaChange,
  onItensPorPaginaChange,
}) {
  if (totalItens === 0) return null;

  const inicio = (paginaAtual - 1) * itensPorPagina + 1;
  const fim = Math.min(paginaAtual * itensPorPagina, totalItens);

  return (
    <nav className="paginacao" aria-label="Paginação de filmes">
      <div className="paginacao-info" aria-live="polite">
        A mostrar <strong>{inicio}–{fim}</strong> de <strong>{totalItens}</strong> filmes
      </div>

      <div className="paginacao-controlos">
        <label htmlFor="itens-por-pagina">Por página:</label>
        <select
          id="itens-por-pagina"
          value={itensPorPagina}
          onChange={(e) => onItensPorPaginaChange(Number(e.target.value))}
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={40}>40</option>
        </select>

        <button
          type="button"
          disabled={paginaAtual <= 1}
          onClick={() => onPaginaChange(paginaAtual - 1)}
        >
          Anterior
        </button>

        <span>
          Página {paginaAtual} de {totalPaginas}
        </span>

        <button
          type="button"
          disabled={paginaAtual >= totalPaginas}
          onClick={() => onPaginaChange(paginaAtual + 1)}
        >
          Seguinte
        </button>
      </div>
    </nav>
  );
}

const FILTROS_PADRAO = {
  queryGuardada: '',
  ordenarPor: 'popularidade',
  ordem: 'desc',
  filtroAdulto: 'todos',
  notaMinima: 0,
  itensPorPagina: 10,
};

export default function App() {
  const [filtros, setFiltros] = useState(() =>
    lerStorage(CHAVE_FILTROS, FILTROS_PADRAO)
  );

  const [queryInput, setQueryInput] = useState(filtros.queryGuardada || '');
  const [queryImediata, setQueryImediata] = useState(filtros.queryGuardada || '');
  const [paginaAtual, setPaginaAtual] = useState(1);

  const [favoritos, setFavoritos] = useState(() =>
    lerStorage(CHAVE_FAVORITOS, [])
  );

  const queryDebounced = useDebounce(queryInput, 400);
  const queryEfetiva =
    queryImediata !== queryDebounced ? queryDebounced : queryImediata;

  useEffect(() => {
    const atualizados = { ...filtros, queryGuardada: queryEfetiva };
    gravarStorage(CHAVE_FILTROS, atualizados);
  }, [filtros, queryEfetiva]);

  useEffect(() => {
    gravarStorage(CHAVE_FAVORITOS, favoritos);
  }, [favoritos]);

  const { estado, filmes, erroMensagem, tentarDeNovo } = usePesquisaFilmes({
    query: queryEfetiva,
    sort: filtros.ordenarPor,
    order: filtros.ordem,
  });

  useEffect(() => {
    setPaginaAtual(1);
  }, [
    queryEfetiva,
    filtros.ordenarPor,
    filtros.ordem,
    filtros.filtroAdulto,
    filtros.notaMinima,
    filtros.itensPorPagina,
  ]);

  function atualizarFiltro(campo, valor) {
    setFiltros((f) => ({ ...f, [campo]: valor, queryGuardada: queryEfetiva }));
  }

  function handlePesquisaImediata(termo) {
    setQueryImediata(termo);
    setQueryInput(termo);
  }

  const filmesFiltradosOrdenados = useMemo(() => {
    let lista = [...filmes];

    if (filtros.filtroAdulto === 'naoAdulto') {
      lista = lista.filter((f) => !f.adulto);
    } else if (filtros.filtroAdulto === 'apenasAdulto') {
      lista = lista.filter((f) => Boolean(f.adulto));
    }

    if (filtros.notaMinima > 0) {
      lista = lista.filter((f) => (Number(f.nota) || 0) >= filtros.notaMinima);
    }

    const dir = filtros.ordem === 'asc' ? 1 : -1;
    lista.sort((a, b) => {
      if (filtros.ordenarPor === 'titulo') {
        return (
          (a.titulo || '').localeCompare(b.titulo || '', 'pt', {
            sensitivity: 'base',
          }) * dir
        );
      }
      if (filtros.ordenarPor === 'dataLancamento') {
        const da = a.dataLancamento ? new Date(a.dataLancamento).getTime() : 0;
        const db = b.dataLancamento ? new Date(b.dataLancamento).getTime() : 0;
        return (da - db) * dir;
      }
      if (filtros.ordenarPor === 'nota') {
        return ((Number(a.nota) || 0) - (Number(b.nota) || 0)) * dir;
      }
      return ((Number(a.popularidade) || 0) - (Number(b.popularidade) || 0)) * dir;
    });

    return lista;
  }, [
    filmes,
    filtros.filtroAdulto,
    filtros.notaMinima,
    filtros.ordenarPor,
    filtros.ordem,
  ]);

  const totalItens = filmesFiltradosOrdenados.length;
  const totalPaginas = Math.max(1, Math.ceil(totalItens / filtros.itensPorPagina));

  const filmesPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * filtros.itensPorPagina;
    return filmesFiltradosOrdenados.slice(inicio, inicio + filtros.itensPorPagina);
  }, [filmesFiltradosOrdenados, paginaAtual, filtros.itensPorPagina]);

  function ehFavorito(filme) {
    const id = filme.id ?? filme.titulo;
    return favoritos.some((f) => (f.id ?? f.titulo) === id);
  }

  function alternarFavorito(filme) {
    const id = filme.id ?? filme.titulo;
    setFavoritos((atual) =>
      atual.some((f) => (f.id ?? f.titulo) === id)
        ? atual.filter((f) => (f.id ?? f.titulo) !== id)
        : [...atual, filme]
    );
  }

  return (
    <div className="app-container">
      <header>
        <h1>Pesquisa de Filmes — TMDB</h1>
        <p>
          SPA React + Vite com pesquisa (debounce/Enter), filtros, ordenação,
          paginação no cliente e favoritos persistentes.
        </p>
      </header>

      <BarraPesquisa
        valor={queryInput}
        onChange={(novo) => {
          setQueryInput(novo);
          setQueryImediata(novo);
        }}
        onPesquisaImediata={handlePesquisaImediata}
      />

      <FiltrosOrdenacao
        ordenarPor={filtros.ordenarPor}
        onOrdenarPorChange={(v) => atualizarFiltro('ordenarPor', v)}
        ordem={filtros.ordem}
        onOrdemChange={(v) => atualizarFiltro('ordem', v)}
        filtroAdulto={filtros.filtroAdulto}
        onFiltroAdultoChange={(v) => atualizarFiltro('filtroAdulto', v)}
        notaMinima={filtros.notaMinima}
        onNotaMinimaChange={(v) => atualizarFiltro('notaMinima', v)}
      />

      <main>
        <EstadoMensagem
          estado={estado}
          mensagemErro={erroMensagem}
          onRetry={tentarDeNovo}
          temQuery={(queryEfetiva || '').trim().length >= 2}
        />

        {estado === 'success' && totalItens === 0 && (
          <EstadoMensagem estado="empty" temQuery />
        )}

        {estado === 'success' && totalItens > 0 && (
          <>
            <ListaFilmes
              filmes={filmesPaginados}
              ehFavorito={ehFavorito}
              onToggleFavorito={alternarFavorito}
            />
            <Paginacao
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              totalItens={totalItens}
              itensPorPagina={filtros.itensPorPagina}
              onPaginaChange={setPaginaAtual}
              onItensPorPaginaChange={(v) => atualizarFiltro('itensPorPagina', v)}
            />
          </>
        )}
      </main>

      <footer className="rodape-tmdb">
        <img
          src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9a58d60e3fa6f5d.svg"
          alt="The Movie Database (TMDB)"
        />
        <span>
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </span>
      </footer>
    </div>
  );
}