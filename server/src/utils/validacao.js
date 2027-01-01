const ORDENACOES_VALIDAS = ['titulo', 'dataLancamento', 'nota', 'popularidade'];

export function validarQuery(query) {
  return typeof query === 'string' && query.trim().length > 0 && query.length <= 100;
}

export function validarPagina(pagina) {
  if (pagina === undefined) return true;
  if (typeof pagina !== 'string' || !/^\d+$/.test(pagina)) return false;

  const numero = Number(pagina);
  return Number.isSafeInteger(numero) && numero > 0;
}

export function validarLimite(limite) {
  if (limite === undefined) return true;
  if (typeof limite !== 'string' || !/^\d+$/.test(limite)) return false;

  const numero = Number(limite);
  return Number.isSafeInteger(numero) && numero >= 20 && numero <= 100;
}

export function validarOrdenacao(ordenacao) {
  return ORDENACOES_VALIDAS.includes(ordenacao);
}

export function validarOrdem(ordem) {
  return ordem === 'asc' || ordem === 'desc';
}

export function validarId(id) {
  if (typeof id !== 'string' || !/^\d+$/.test(id)) return false;

  const numero = Number(id);
  return Number.isSafeInteger(numero) && numero > 0;
}