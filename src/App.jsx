import React, { useEffect, useMemo, useState } from 'react';
import './App.css';
import { useDebounce } from './debounce';
import { usePesquisaFilmes } from './hooks/usePesquisaFilmes';
import { useFavoritos, useFiltrosPersistidos } from './hooks/usePersistencia';
import { BarraPesquisa } from './components/BarraPesquisa';
import { FiltrosOrdenacao } from './components/FiltrosOrdenacao';
import { EstadoMensagem } from './components/EstadoMensagem';
import { ListaFilmes } from './components/ListaFilmes';
import { Paginacao } from './components/Paginacao';

const FILTROS_PADRAO = {
  queryGuardada: '',
  ordenarPor: 'popularidade',
  ordem: 'desc',
  filtroAdulto: 'todos',
  notaMinima: 0,
  itensPorPagina: 10,
};

export default function App() {
  const [filtros, setFiltros] = useFiltrosPersistidos(FILTROS_PADRAO);
  const [favoritos, setFavoritos] = useFavoritos();

  const [queryInput, setQueryInput] = useState(filtros.queryGuardada || '');
  const [queryForcada, setQueryForcada] = useState(null);
  const [paginaAtual, setPaginaAtual] = useState(1);

  const queryDebounced = useDebounce(queryInput, 400);

  useEffect(() => {
    if (queryForcada !== null && queryForcada !== queryInput) {
      setQueryForcada(null);
    }
  }, [queryInput, queryForcada]);

  const queryEfetiva = queryForcada !== null ? queryForcada : queryDebounced;

  useEffect(() => {
    if (filtros.queryGuardada !== queryEfetiva) {
      setFiltros((f) => ({ ...f, queryGuardada: queryEfetiva }));
    }
  }, [queryEfetiva, filtros.queryGuardada, setFiltros]);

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
    setFiltros((f) => ({ ...f, [campo]: valor }));
  }

    function handlePesquisaImediata(termo) {
    setQueryInput(termo);
    setQueryForcada(termo);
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

  const temQuery = (queryEfetiva || '').trim().length >= 2;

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
        onChange={setQueryInput}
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
          temQuery={temQuery}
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
        <img src="/tmdb-logo.svg" alt="The Movie Database (TMDB)" />
        <span>
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </span>
      </footer>
    </div>
  );
}