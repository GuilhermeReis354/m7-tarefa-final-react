import React from 'react';

export function FiltrosOrdenacao({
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