import React from 'react';

export function Paginacao({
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