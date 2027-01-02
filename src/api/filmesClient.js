const TIMEOUT_MS = 8000;

export class ErroApi extends Error {
  constructor(message, { status = 0, tipo = 'ERRO' } = {}) {
    super(message);
    this.name = 'ErroApi';
    this.status = status;
    this.tipo = tipo;
  }
}

export async function fetchComTimeout(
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

export async function pesquisarFilmes({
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