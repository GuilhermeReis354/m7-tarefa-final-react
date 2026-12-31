import 'dotenv/config';
import app from './app.js';

const port = process.env.PORT || 3001;

// Inicia o servidor na porta configurada.
app.listen(port, () => {
  console.log(`Servidor a escutar na porta ${port}`);
});