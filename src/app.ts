import express, { Application } from 'express';
import cors from 'cors';
import routes from './routes';

const app: Application = express();

// Middlewares globais
app.use(cors());
app.use(express.json());

// Rotas prefixadas
app.use('/api/v1', routes);

export default app;
