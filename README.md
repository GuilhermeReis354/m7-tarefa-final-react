# Pesquisa de Filmes

Aplicação em React para pesquisar filmes, com um servidor Express que vai buscar os dados à TMDB.

## API

Usamos a API da TMDB (The Movie Database).
Documentação: https://developer.themoviedb.org/docs

Endpoints da TMDB usados pelo servidor:

- GET /3/search/movie para pesquisar
- GET /3/movie/{id} para ver um filme

Mais detalhes em api/README.md. O contrato entre o cliente e o servidor está em api/contrato.md.

## Campos extraídos do JSON

- title (texto)
- overview (texto)
- release_date (data)
- vote_average (número)
- popularity (número)
- adult (booleano)
- poster_path (imagem)

## Servidor

Precisa de Node.js 18 ou mais recente e de uma chave da TMDB.

    cd server
    npm install

Copiar server/.env.example para server/.env e pôr a chave em TMDB_API_KEY. Depois:

    npm run dev

O servidor fica em http://localhost:3001.

Rotas:

- GET /api/filmes/pesquisa?query=...&limite=...&sort=...&order=...
- GET /api/filmes/:id

## Cliente

Com o servidor a correr, noutro terminal na raiz do projeto:

    npm install
    npm run dev

A app abre em http://localhost:5173.

O Vite tem um proxy (vite.config.js) que envia os pedidos /api para o servidor em http://localhost:3001. Assim o browser não tem problemas de CORS e a chave da TMDB nunca sai do servidor.

## Persistência

Usamos localStorage:

- m7_filmes_favoritos_v1 guarda os filmes favoritos
- m7_filmes_filtros_v1 guarda a última pesquisa, os filtros, a ordenação e o número de filmes por página

Para testar: pesquisar um filme, marcar como favorito e mudar os filtros. Depois recarregar a página (F5). A pesquisa e os filtros voltam como estavam e o filme continua marcado. Os dados podem ser vistos no browser em F12 > Application > Local Storage.