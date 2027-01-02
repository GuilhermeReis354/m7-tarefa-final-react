import React from 'react';

export function EstadoMensagem({ estado, mensagemErro, onRetry, temQuery }) {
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