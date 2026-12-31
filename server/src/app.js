import cors from 'cors';
import express from 'express';
import { routerFilmes } from './routes/filmes.js';
import { middlewareErros } from './middleware/erros.js';

// Configura a aplicação Express.
const app = express();

app.use(express.json());
app.use(cors());
app.use('/api/filmes', routerFilmes);

app.use((req, res, next) => {
	const erro = new Error('A rota solicitada não existe.');
	erro.status = 404;
	erro.codigo = 'ROTA_NAO_ENCONTRADA';
	next(erro);
});

app.use(middlewareErros);

export default app;