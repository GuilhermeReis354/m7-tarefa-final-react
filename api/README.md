API — The Movie Database (TMDB)

A aplicação usa a API da TMDB para pesquisar filmes.

Documentação: https://developer.themoviedb.org/docs

Endpoints usados

O cliente nunca fala diretamente com a TMDB. É o servidor (`server/`) que faz estes pedidos:

| Para quê | Pedido à TMDB |
|---|---|
| Pesquisar filmes | `GET https://api.themoviedb.org/3/search/movie?query=...&page=...&language=pt-PT&include_adult=false` |
| Detalhe de um filme | `GET https://api.themoviedb.org/3/movie/{id}?language=pt-PT` |
| Poster (imagem) | `https://image.tmdb.org/t/p/w342{poster_path}` |

Autenticação

A TMDB exige uma chave, enviada no parâmetro `api_key`. A chave fica no ficheiro `server/.env` (que não vai para o Git) e o servidor junta-a a cada pedido. Assim, a chave nunca chega ao browser.