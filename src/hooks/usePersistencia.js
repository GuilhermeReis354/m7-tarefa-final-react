import { useEffect, useState } from 'react';

const CHAVE_FAVORITOS = 'm7_filmes_favoritos_v1';
const CHAVE_FILTROS = 'm7_filmes_filtros_v1';

export function lerStorage(chave, fallback) {
  try {
    const raw = localStorage.getItem(chave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function gravarStorage(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
  }
}

export function useEstadoPersistente(chave, padrao) {
  const [valor, setValor] = useState(() => {
    const guardado = lerStorage(chave, padrao);
    if (
      guardado &&
      typeof guardado === 'object' &&
      !Array.isArray(guardado) &&
      padrao &&
      typeof padrao === 'object' &&
      !Array.isArray(padrao)
    ) {
      return { ...padrao, ...guardado };
    }
    return guardado;
  });

  useEffect(() => {
    gravarStorage(chave, valor);
  }, [chave, valor]);

  return [valor, setValor];
}

export function useFavoritos() {
  return useEstadoPersistente(CHAVE_FAVORITOS, []);
}

export function useFiltrosPersistidos(padrao) {
  return useEstadoPersistente(CHAVE_FILTROS, padrao);
}