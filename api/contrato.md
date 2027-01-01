# Contrato API-UI

O cliente (React) só fala com o nosso servidor. É o servidor que fala com a TMDB e guarda a chave.

Endereço: /api (em desenvolvimento, o Vite envia para http://localhost:3001)

Todos os pedidos são GET, com o header Accept: application/json

## 1. Pesquisar filmes

GET /api/filmes/pesquisa?query=matrix&limite=40&sort=nota&order=desc

- query: o que se procura (obrigatório, até 100 caracteres)
- limite: quantos filmes receber, de 20 a 100 (por omissão 40)
- sort: ordenar por titulo, dataLancamento, nota ou popularidade (por omissão popularidade)
- order: asc (crescente) ou desc (decrescente) (por omissão desc)

A divisão em páginas é feita no cliente.

## 2. Ver um filme

GET /api/filmes/603

O número no fim é o id do filme.

## 3. Respostas

Pesquisa:

    {
      "resultados": [ ... ],
      "totalResultados": 52,
      "totalPaginas": 3,
      "limite": 40
    }

Se não houver filmes, resultados vem [].

Filme:

    {
      "id": 603,
      "titulo": "Matrix",
      "sinopse": "...",
      "dataLancamento": "1999-03-31",
      "nota": 8.2,
      "popularidade": 45.3,
      "adulto": false,
      "posterUrl": "https://image.tmdb.org/t/p/w342/....jpg"
    }

Campos da TMDB que usamos:

- title = titulo
- overview = sinopse
- release_date = dataLancamento
- vote_average = nota
- popularity = popularidade
- adult = adulto
- poster_path = posterUrl

No enunciado aparece q, page e limit. Nós usamos query e limite. Não há page porque a paginação é feita no cliente.