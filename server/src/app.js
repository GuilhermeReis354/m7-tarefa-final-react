import cors from 'cors';
import express from 'express';

// Configura a aplicação Express.
const app = express();

app.use(express.json());
app.use(cors());

export default app;