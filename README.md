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