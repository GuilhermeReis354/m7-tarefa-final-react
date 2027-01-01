import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { useDebounce } from './debounce';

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

function obterUrlPoster(posterPath) {
  if (!posterPath || typeof posterPath !== 'string') return POSTER_FALLBACK;
  if (posterPath.startsWith('http')) return posterPath;
  return `https://image.tmdb.org/t/p/w500${posterPath}`;
}

function normalizarPayload(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.data)) return payload.data;
  if (payload && Array.isArray(payload.results)) return payload.results;
  if (payload && Array.isArray(payload.filmes)) return payload.filmes;
  return [];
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
      if (response.status === 404) {
        throw new ErroApi('Nenhum filme encontrado para os critérios indicados.', {
          status: 404,
          tipo: 'NOT_FOUND',
        });
      }
      if (response.status === 401) {
        throw new ErroApi('Chave da API inválida ou em falta (401).', {
          status: 401,
          tipo: 'AUTH',
        });
      }
      if (response.status === 429) {
        throw new ErroApi('Demasiados pedidos à API (429). Aguarda e tenta novamente.', {
          status: 429,
          tipo: 'RATE_LIMIT',
        });
      }
      throw new ErroApi(`O servidor respondeu com erro (${response.status}).`, {
        status: response.status,
        tipo: 'HTTP',
      });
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

async function pesquisarFilmes({ q = '', genre = '', signal } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (genre) params.set('genre', genre);

  const qs = params.toString();
  const url = `/api/filmes/pesquisa${qs ? `?${qs}` : ''}`;
  const payload = await fetchComTimeout(url, { signal });
  return normalizarPayload(payload);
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

function usePesquisaFilmes({ q, genre }) {
  const [estado, setEstado] = useState('loading');
  const [filmes, setFilmes] = useState([]);
  const [erroMensagem, setErroMensagem] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const tentarDeNovo = useCallback(() => setTentativa((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    async function carregar() {
      setEstado('loading');
      setErroMensagem('');

      try {
        const lista = await pesquisarFilmes({
          q,
          genre,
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
        setErroMensagem(err.message || 'Ocorreu um erro inesperado.');
        setEstado('error');
      }
    }

    carregar();
    return () => controller.abort();
  }, [q, genre, tentativa]);

  return { estado, filmes, erroMensagem, tentarDeNovo };
}

function BarraPesquisa({ valor, onChange, onPesquisaImediata }) {
  const inputRef = useRef(null);
  const [erroValidacao, setErroValidacao] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const input = inputRef.current;
    const termo = valor.trim();

    if (termo.length > 0 && termo.length < 2) {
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
          name="q"
          type="search"
          placeholder="Ex.: Matrix, Inception, Dune…"
          value={valor}
          onChange={handleChange}
          minLength={2}
          maxLength={80}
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

const GENEROS = [
  { id: '', nome: 'Todos os géneros' },
  { id: '28', nome: 'Ação' },
  { id: '35', nome: 'Comédia' },
  { id: '18', nome: 'Drama' },
  { id: '878', nome: 'Ficção Científica' },
  { id: '27', nome: 'Terror' },
  { id: '10749', nome: 'Romance' },
  { id: '16', nome: 'Animação' },
];

function FiltrosOrdenacao({
  genero,
  onGeneroChange,
  ordenarPor,
  onOrdenarPorChange,
  ordem,
  onOrdemChange,
}) {
  return (
    <section className="filtros-ordenacao" aria-label="Filtros e ordenação">
      <div className="campo">
        <label htmlFor="filtro-genero">Género</label>
        <select
          id="filtro-genero"
          value={genero}
          onChange={(e) => onGeneroChange(e.target.value)}
        >
          {GENEROS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nome}
            </option>
          ))}
        </select>
      </div>

      <div className="campo">
        <label htmlFor="ordenar-por">Ordenar por</label>
        <select
          id="ordenar-por"
          value={ordenarPor}
          onChange={(e) => onOrdenarPorChange(e.target.value)}
        >
          <option value="titulo">Título</option>
          <option value="data">Data de lançamento</option>
          <option value="avaliacao">Avaliação</option>
        </select>
      </div>

      <div className="campo">
        <label htmlFor="ordem">Direção</label>
        <select id="ordem" value={ordem} onChange={(e) => onOrdemChange(e.target.value)}>
          <option value="asc">Ascendente</option>
          <option value="desc">Descendente</option>
        </select>
      </div>
    </section>
  );
}

function EstadoMensagem({ estado, mensagemErro, onRetry }) {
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
        <p>Nenhum filme encontrado. Experimenta outro termo ou filtro.</p>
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

  const titulo = formatarTexto(filme.title ?? filme.name);
  const data = formatarData(filme.release_date ?? filme.first_air_date);
  const avaliacao = formatarNumero(filme.vote_average);
  const adulto = formatarBooleano(Boolean(filme.adult));
  const poster = imgErro ? POSTER_FALLBACK : obterUrlPoster(filme.poster_path);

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
        <dl className="meta">
          <div>
            <dt>Lançamento:</dt>
            <dd>{data}</dd>
          </div>
          <div>
            <dt>Avaliação:</dt>
            <dd>{avaliacao} / 10</dd>
          </div>
          <div>
            <dt>Adulto:</dt>
            <dd>
              <span className={`badge ${filme.adult ? 'badge-sim' : 'badge-nao'}`}>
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
          key={filme.id ?? `${filme.title}-${filme.release_date}`}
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
  termoGuardado: '',
  genero: '',
  ordenarPor: 'titulo',
  ordem: 'asc',
  itensPorPagina: 10,
};

export default function App() {
  const [filtros, setFiltros] = useState(() =>
    lerStorage(CHAVE_FILTROS, FILTROS_PADRAO)
  );

  const [termoInput, setTermoInput] = useState(filtros.termoGuardado || '');
  const [termoImediato, setTermoImediato] = useState(filtros.termoGuardado || '');
  const [paginaAtual, setPaginaAtual] = useState(1);

  const [favoritos, setFavoritos] = useState(() =>
    lerStorage(CHAVE_FAVORITOS, [])
  );

  const termoDebounced = useDebounce(termoInput, 400);
  const termoEfetivo =
    termoImediato !== termoDebounced ? termoDebounced : termoImediato;

  useEffect(() => {
    const atualizados = { ...filtros, termoGuardado: termoEfetivo };
    setFiltros(atualizados);
    gravarStorage(CHAVE_FILTROS, atualizados);
  }, [termoEfetivo]);

  useEffect(() => {
    gravarStorage(CHAVE_FAVORITOS, favoritos);
  }, [favoritos]);

  const { estado, filmes, erroMensagem, tentarDeNovo } = usePesquisaFilmes({
    q: termoEfetivo,
    genre: filtros.genero,
  });

  useEffect(() => {
    setPaginaAtual(1);
  }, [
    termoEfetivo,
    filtros.genero,
    filtros.ordenarPor,
    filtros.ordem,
    filtros.itensPorPagina,
  ]);

  function atualizarFiltro(campo, valor) {
    setFiltros((f) => ({ ...f, [campo]: valor }));
  }

  function handlePesquisaImediata(termo) {
    setTermoImediato(termo);
    setTermoInput(termo);
  }

  const filmesFiltradosOrdenados = useMemo(() => {
    let lista = [...filmes];

    if (filtros.genero) {
      const gid = Number(filtros.genero);
      const temInfoGenero = lista.some(
        (f) => Array.isArray(f.genre_ids) || Array.isArray(f.genres)
      );
      if (temInfoGenero) {
        lista = lista.filter((f) => {
          if (Array.isArray(f.genre_ids)) return f.genre_ids.includes(gid);
          if (Array.isArray(f.genres))
            return f.genres.some((g) => Number(g.id) === gid);
          return true;
        });
      }
    }

    const dir = filtros.ordem === 'asc' ? 1 : -1;
    lista.sort((a, b) => {
      if (filtros.ordenarPor === 'titulo') {
        return (
          (a.title || '').localeCompare(b.title || '', 'pt', {
            sensitivity: 'base',
          }) * dir
        );
      }
      if (filtros.ordenarPor === 'data') {
        const da = a.release_date ? new Date(a.release_date).getTime() : 0;
        const db = b.release_date ? new Date(b.release_date).getTime() : 0;
        return (da - db) * dir;
      }
      if (filtros.ordenarPor === 'avaliacao') {
        return ((Number(a.vote_average) || 0) - (Number(b.vote_average) || 0)) * dir;
      }
      return 0;
    });

    return lista;
  }, [filmes, filtros.genero, filtros.ordenarPor, filtros.ordem]);

  const totalItens = filmesFiltradosOrdenados.length;
  const totalPaginas = Math.max(1, Math.ceil(totalItens / filtros.itensPorPagina));

  const filmesPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * filtros.itensPorPagina;
    return filmesFiltradosOrdenados.slice(inicio, inicio + filtros.itensPorPagina);
  }, [filmesFiltradosOrdenados, paginaAtual, filtros.itensPorPagina]);

  function ehFavorito(filme) {
    const id = filme.id ?? filme.title;
    return favoritos.some((f) => (f.id ?? f.title) === id);
  }

  function alternarFavorito(filme) {
    const id = filme.id ?? filme.title;
    setFavoritos((atual) =>
      atual.some((f) => (f.id ?? f.title) === id)
        ? atual.filter((f) => (f.id ?? f.title) !== id)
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
        valor={termoInput}
        onChange={(novo) => {
          setTermoInput(novo);
          setTermoImediato(novo);
        }}
        onPesquisaImediata={handlePesquisaImediata}
      />

      <FiltrosOrdenacao
        genero={filtros.genero}
        onGeneroChange={(v) => atualizarFiltro('genero', v)}
        ordenarPor={filtros.ordenarPor}
        onOrdenarPorChange={(v) => atualizarFiltro('ordenarPor', v)}
        ordem={filtros.ordem}
        onOrdemChange={(v) => atualizarFiltro('ordem', v)}
      />

      <main>
        <EstadoMensagem
          estado={estado}
          mensagemErro={erroMensagem}
          onRetry={tentarDeNovo}
        />

        {estado === 'success' && totalItens === 0 && (
          <EstadoMensagem estado="empty" />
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
    </div>
  );
}