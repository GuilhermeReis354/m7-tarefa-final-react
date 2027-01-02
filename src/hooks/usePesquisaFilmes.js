import { useCallback, useEffect, useState } from 'react';
import { pesquisarFilmes } from '../api/filmesClient';

export function usePesquisaFilmes({ query, sort, order }) {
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