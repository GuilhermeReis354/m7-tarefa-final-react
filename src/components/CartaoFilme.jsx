import React, { useState } from 'react';
import {
  formatarTexto,
  formatarNumero,
  formatarData,
  formatarBooleano,
  obterUrlPoster,
  POSTER_FALLBACK,
} from '../utils/formatadores';

export function CartaoFilme({ filme, favorito, onToggleFavorito }) {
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