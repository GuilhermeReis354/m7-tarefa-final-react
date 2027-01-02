import React from 'react';
import { CartaoFilme } from './CartaoFilme';

export function ListaFilmes({ filmes, ehFavorito, onToggleFavorito }) {
  if (!filmes.length) return null;
  return (
    <section className="grelha-filmes" aria-label="Lista de filmes">
      {filmes.map((filme) => (
        <CartaoFilme
          key={filme.id ?? `${filme.titulo}-${filme.dataLancamento}`}
          filme={filme}
          favorito={ehFavorito(filme)}
          onToggleFavorito={onToggleFavorito}
        />
      ))}
    </section>
  );
}